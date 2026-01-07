import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import queueWorkerRedisClient from '../../libs/queueWorkerRedisClient'
import Logger from '../../libs/logger'
import dbModels from '../../db/models'

const redis = queueWorkerRedisClient.client
const LiveStreamMetadata = dbModels.LiveStreamMetadata

/**
 * StreamImageUpdateWorker
 *
 * Worker to periodically update the streamImageUrl of active live streams
 * using the latest image URL buffered in Redis from ZegoCloud moderation callbacks.
 *
 * For each active stream, fetches the latest image URL from Redis
 * and updates the streamImageUrl in the database if available.
 */
class StreamImageUpdateWorker extends WorkerBase {
  async run () {
    try {
      // Fetch all active live streams
      const activeStreams = await LiveStreamMetadata.findAll({
        where: { isLiveStreamActive: true },
        attributes: ['meetingId']
      })

      for (const stream of activeStreams) {
        const meetingId = stream.meetingId
        if (!meetingId) continue
        // Redis key for latest image
        const redisKey = `live_stream_image:${meetingId}`
        const redisData = await redis.get(redisKey)
        if (redisData) {
          let parsed
          try {
            parsed = JSON.parse(redisData)
          } catch (e) {
            parsed = { imgUrl: redisData, count: 1, firstTime: Date.now(), lastTime: Date.now() }
          }
          // Update streamImageUrl, moreDetails, and updatedAt in DB
          await LiveStreamMetadata.update(
            {
              streamImageUrl: parsed.imgUrl,
              moreDetails: {
                moderationImage: {
                  imgUrl: parsed.imgUrl,
                  count: parsed.count,
                  firstTime: parsed.firstTime,
                  lastTime: parsed.lastTime
                }
              },
              updatedAt: new Date()
            },
            { where: { meetingId } }
          )
          Logger.info('Updated streamImageUrl and moreDetails for meetingId', { meetingId, streamImageUrl: parsed.imgUrl, count: parsed.count, firstTime: parsed.firstTime, lastTime: parsed.lastTime })
        }
      }
      return { message: 'Stream images updated' }
    } catch (err) {
      Logger.error('Error in StreamImageUpdateWorker', { error: err?.message || err })
      throw err
    }
  }
}

export default async (job) => {
  const result = await StreamImageUpdateWorker.run({ job })
  return result
}

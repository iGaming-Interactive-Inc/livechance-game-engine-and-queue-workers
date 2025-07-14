import redis from '../libs/pubSubRedisClient'

/**
 * @function removeData
 * @param {string} cacheKey - cacheKey
 */
export const removeAllData = async (cacheKeyPattern) => {
  const allMatchingKeys = await redis.client.keys(cacheKeyPattern)
  allMatchingKeys.length && await redis.client.del(allMatchingKeys)
}

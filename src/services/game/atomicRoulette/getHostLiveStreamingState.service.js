import ServiceBase from '../../../libs/serviceBase'

/**
 * @export
 * @class GetHostLiveStreamingStateService
 * @extends {ServiceBase}
 */
export default class GetHostLiveStreamingStateService extends ServiceBase {
  async run () {
    const {
      dbModels: { User: UserModel, LiveStreamMetadata: LiveStreamMetadataModel }
    } = this.context

    const hostDetails = await UserModel.findOne({
      where: { id: this.args.userId },
      include: {
        model: LiveStreamMetadataModel,
        where: { meetingId: this.args.meetingId, isLiveStreamActive: true },
        as: 'liveStreams',
        required: true,
        attributes: ['activeGameId']
      },
      attributes: ['isLiveStreamingActive']
    })
    return hostDetails?.toJSON() || false
  }
}

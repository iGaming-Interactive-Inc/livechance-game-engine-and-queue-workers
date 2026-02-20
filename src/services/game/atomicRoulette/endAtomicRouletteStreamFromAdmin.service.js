import ServiceBase from '../../../libs/serviceBase'
import AtomicRouletteEmitter from '../../../socket-resources/emitters/atomicRoulette.emitter'
import { atomicRouletteQueue, JOB_ATOMIC_ROULETTE_STOP_ROUND } from '../../../queues/atomicRoulette.queue'

export default class EndAtomicRouletteStreamFromAdminService extends ServiceBase {
  async run() {
    const { meetingId } = this.args

    AtomicRouletteEmitter.emitAtomicRouletteStreamEnded({ meetingId, message: 'stream ended' })
    console.log('Emitter chl gaya!!')
    return { message: 'Stream ended successfully' }
  }
}

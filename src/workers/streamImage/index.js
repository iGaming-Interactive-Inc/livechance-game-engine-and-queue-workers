import path from 'path'
import { streamImageQueue, JOB_STREAM_IMAGE_UPDATE } from '../../queues/streamImage.queue'

streamImageQueue.process(JOB_STREAM_IMAGE_UPDATE, 1, path.join(__dirname, './streamImageUpdate.worker'))

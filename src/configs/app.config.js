import convict from 'convict'
import dotenv from 'dotenv'
import fs from 'fs'

if (fs.existsSync('.env')) {
  const envConfig = dotenv.parse(fs.readFileSync('.env'))

  for (const key in envConfig) {
    process.env[key] = envConfig[key]
  }
}

const config = convict({
  app: {
    name: {
      doc: 'Name of the service',
      format: String,
      default: 'Game Engine',
      env: 'APP_NAME'
    },
    appName: {
      doc: 'Name of the application',
      format: String,
      default: 'Live-Chance',
      env: 'APP_NAME'
    }
  },

  env: {
    doc: 'The application environment.',
    format: ['production', 'development', 'staging', 'test'],
    default: 'development',
    env: 'NODE_ENV'
  },

  port: {
    doc: 'The port to bind.',
    format: 'port',
    default: 8080,
    env: 'PORT'
  },

  basic_auth: {
    username: {
      doc: 'Basic Auth User Name',
      format: String,
      default: 'rome_username',
      env: 'BASIC_AUTH_USERNAME'
    },
    password: {
      doc: 'Basic Auth User Password',
      format: String,
      default: 'rome_password',
      env: 'BASIC_AUTH_PASSWORD'
    }
  },

  db: {
    name: {
      doc: 'Database Name',
      format: String,
      default: 'api',
      env: 'DB_NAME'
    },
    username: {
      doc: 'Database user',
      format: String,
      default: 'postgres',
      env: 'DB_USERNAME'
    },
    password: {
      doc: 'Database password',
      format: '*',
      default: 'postgres',
      env: 'DB_PASSWORD'
    },
    host: {
      doc: 'DB host',
      format: String,
      default: '127.0.0.1',
      env: 'DB_HOST'
    },
    port: {
      doc: 'DB PORT',
      format: 'port',
      default: '5432',
      env: 'DB_PORT'
    }
  },

  slave_db: {
    name: {
      doc: 'Database Name',
      format: String,
      default: 'api',
      env: 'SLAVE_DB_NAME'
    },
    username: {
      doc: 'Database user',
      format: String,
      default: 'postgres',
      env: 'SLAVE_DB_USERNAME'
    },
    password: {
      doc: 'Database password',
      format: '*',
      default: 'postgres',
      env: 'SLAVE_DB_PASSWORD'
    },
    host: {
      doc: 'DB host',
      format: String,
      default: '127.0.0.1',
      env: 'SLAVE_DB_HOST'
    },
    port: {
      doc: 'DB PORT',
      format: 'port',
      default: '5432',
      env: 'SLAVE_DB_PORT'
    }
  },

  queue_worker_redis_db: {
    password: {
      doc: 'Redis Database password',
      format: '*',
      default: '',
      env: 'QUEUE_WORKER_REDIS_DB_PASSWORD'
    },
    host: {
      doc: 'Redis DB host',
      format: String,
      default: '127.0.0.1',
      env: 'QUEUE_WORKER_REDIS_DB_HOST'
    },
    port: {
      doc: 'Redis DB PORT',
      format: 'port',
      default: 6379,
      env: 'QUEUE_WORKER_REDIS_DB_PORT'
    }
  },

  pub_sub_redis_db: {
    password: {
      doc: 'Redis Database password',
      format: '*',
      default: '',
      env: 'PUB_SUB_REDIS_DB_PASSWORD'
    },
    host: {
      doc: 'Redis DB host',
      format: String,
      default: '127.0.0.1',
      env: 'PUB_SUB_REDIS_DB_HOST'
    },
    port: {
      doc: 'Redis DB PORT',
      format: 'port',
      default: 6379,
      env: 'PUB_SUB_REDIS_DB_PORT'
    }
  },

  log_level: {
    doc: 'level of logs to show',
    format: String,
    default: 'debug',
    env: 'LOG_LEVEL'
  },

  game_engine_request_validation_security_key: {
    format: String,
    default: 'game_engine_request_validation_security_key',
    env: 'GAME_ENGINE_REQUEST_VALIDATION_SECURITY_KEY'
  },

  vendor: {
    type: {
      default: '',
      env: 'VENDOR'
    }
  },

  mailgun: {
    apiKey: {
      default: '',
      env: 'MAILGUN_APIKEY'
    },
    domain: {
      default: '',
      env: 'MAILGUN_DOMAIN'
    }
  },

  sendgrid: {
    apiKey: {
      default: '',
      env: 'SENDGRID_APIKEY'
    },
    domain: {
      default: '',
      env: 'SENDGRID_DOMAIN'
    },
    port: {
      default: 587,
      env: 'SENDGRID_PORT'
    }
  },

  admin_support: {
    email: {
      default: '',
      env: 'ADMIN_SUPPORT_EMAIL'
    }
  },

  user_backend_app_url: {
    format: String,
    default: '',
    env: 'APP_USER_BACKEND_URL'
  },

  admin_backend_url: {
    doc: 'Admin backend base URL for internal API calls',
    format: String,
    default: 'http://localhost:9102',
    env: 'ADMIN_BACKEND_URL'
  },

  user_backend: {
    ws_url: {
      doc: 'Web socket url of the User backend',
      format: String,
      default: 'ws://localhost:8006',
      env: 'USER_BACKEND_WS_URL'
    },
    basic_auth: {
      username: {
        doc: 'Basic Auth User Name',
        format: String,
        default: 'username',
        env: 'USER_BACKEND_BASIC_AUTH_USERNAME'
      },
      password: {
        doc: 'Basic Auth User Password',
        format: String,
        default: 'password',
        env: 'USER_BACKEND_BASIC_AUTH_PASSWORD'
      }
    }
  },

  vegasSoftware: {
    baseHost: {
      doc: 'Vegas Software API base URL',
      format: String,
      default: '',
      env: 'VEGAS_SOFTWARE_BASE_HOST'
    },
    apiKey: {
      doc: 'Vegas Software API key',
      format: String,
      default: '',
      env: 'VEGAS_SOFTWARE_API_KEY'
    },
    secretKey: {
      doc: 'Vegas Software secret key for hash validation',
      format: String,
      default: '',
      env: 'VEGAS_SOFTWARE_SECRET_KEY'
    },
    siteId: {
      doc: 'Vegas Software site ID',
      format: String,
      default: '',
      env: 'VEGAS_SOFTWARE_SITE_ID'
    },
    gameLaunchBaseUrl: {
      doc: 'Vegas Software game launch base URL',
      format: String,
      default: '',
      env: 'VEGAS_SOFTWARE_GAME_LAUNCH_BASE_URL'
    }
  },

  atomic_roulette_game: {
    default_client_seed: {
      doc: 'Default client seed for atomic roulette game',
      format: String,
      default: 'default_client_seed',
      env: 'ATOMIC_ROULETTE_DEFAULT_CLIENT_SEED'
    }
  }
})

config.validate({ allowed: 'strict' })

export default config

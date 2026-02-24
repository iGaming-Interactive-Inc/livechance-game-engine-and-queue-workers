export default (sequelize, DataTypes) => {
  const LiveStreamMetadata = sequelize.define('LiveStreamMetadata', {
    id: {
      autoIncrement: true,
      type: DataTypes.BIGINT,
      allowNull: false,
      primaryKey: true
    },
    meetingId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    userId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      field: 'user_id'
    },
    defaultStreamUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isLiveStreamActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    startTime: {
      type: DataTypes.DATE,
      allowNull: true
    },
    endTime: {
      type: DataTypes.DATE,
      allowNull: true
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    activeGameId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      field: 'active_game_id'
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    sequelize,
    underscored: true,
    tableName: 'live_stream_metadata',
    schema: 'public',
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: 'live_stream_metadata_pkey',
        unique: true,
        fields: [{ name: 'id' }]
      },
      {
        name: 'index_live_stream_metadata_on_meeting_id',
        fields: [{ name: 'meeting_id' }]
      }
    ]
  })

  LiveStreamMetadata.associate = (models) => {
    LiveStreamMetadata.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    })
    LiveStreamMetadata.hasMany(models.Chat, {
      foreignKey: 'liveStreamId',
      as: 'chats'
    })
  }

  return LiveStreamMetadata
}

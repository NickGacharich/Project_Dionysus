
const mongoose = require("mongoose");

const playbackProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      default: null,
    },
    
    episode: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Episode",
      default: null,
    },

    currentTime: {
      type: Number,
      default: 0,
      min: 0,
    },

    duration: {
      type: Number,
      default: 0,
      min: 0,
    },

    completed: {
      type: Boolean,
      default: false,
    },

    lastWatchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

playbackProgressSchema.index(
  { user: 1, movie: 1 },
  {
    unique: true,
    partialFilterExpression: { movie: { $type: "objectId" } },
  }
);

playbackProgressSchema.index(
  { user: 1, episode: 1 },
  {
    unique: true,
    partialFilterExpression: { episode: { $type: "objectId" } },
  }
);

module.exports = mongoose.model(
  "PlaybackProgress",
  playbackProgressSchema
);

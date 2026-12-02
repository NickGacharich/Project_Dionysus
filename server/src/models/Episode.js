const mongoose = require("mongoose");

const episodeSchema = new mongoose.Schema(
  {
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: true,
    },
    tmdbId: {
      type: Number,
      required: true,
    },
    seasonNumber: {
      type: Number,
      required: true,
    },
    episodeNumber: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    airDate: {
      type: String,
      default: "",
    },
    runtime: {
      type: Number,
      default: null,
    },
    stillUrl: {
      type: String,
      default: "",
    },
    videoUrl: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Each episode number must be unique within a show's season.
episodeSchema.index(
  { show: 1, seasonNumber: 1, episodeNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model("Episode", episodeSchema);
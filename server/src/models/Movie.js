
const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    releaseYear: {
      type: Number,
      required: true
    },

    genres: [{
      type: String
    }],

    posterUrl: String,
    backdropUrl: String,

    videoUrl: {
      type: String,
      default: ''
    },

    trailerUrl: String,

    rating: {
      type: Number,
      default: 0
    },

    type: {
      type: String,
      enum: ['Movie', 'TV Show'],
      default: 'Movie'
    },

    tmdbId: {
      type: Number,
      sparse: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Movie", movieSchema);

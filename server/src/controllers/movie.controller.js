
const mongoose = require("mongoose");
const Movie = require("../models/Movie");
const Episode = require("../models/Episode");
const axios = require("axios");

// GET /api/movies
exports.getMovies = async (req, res, next) => {
  try {
    const movies = await Movie.find().sort({ title: 1 });

    return res.status(200).json({
      success: true,
      count: movies.length,
      movies,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/movies/:id
exports.getMovieById = async (req, res, next) => {
  try {
    const mongoose = require("mongoose");
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID.",
      });
    }

    const movie = await Movie.findById(id);

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: "Movie not found.",
      });
    }

    return res.status(200).json({
      success: true,
      movie,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/movies/:id/seasons
exports.getTvSeasons = async (req, res, next) => {
  try {
    const mongoose = require("mongoose");
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid TV show ID.",
      });
    }

    const show = await Movie.findById(id);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "TV show not found.",
      });
    }

    if (show.type !== "TV Show" || !show.tmdbId) {
      return res.status(400).json({
        success: false,
        message: "This title does not have TV show metadata.",
      });
    }

    const token = process.env.TMDB_READ_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        success: false,
        message: "TMDB is not configured on the server.",
      });
    }

    const response = await axios.get(
      `https://api.themoviedb.org/3/tv/${show.tmdbId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        params: {
          language: "en-US",
        },
      }
    );

    return res.status(200).json({
      success: true,
      seasons: response.data.seasons || [],
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/movies/:id/seasons/:seasonNumber
exports.getTvSeasonEpisodes = async (req, res, next) => {
  try {
    const mongoose = require("mongoose");
    const { id, seasonNumber } = req.params;
    const parsedSeasonNumber = Number(seasonNumber);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid TV show ID.",
      });
    }

    if (
      !Number.isInteger(parsedSeasonNumber) ||
      parsedSeasonNumber < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid season number.",
      });
    }

    const show = await Movie.findById(id);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "TV show not found.",
      });
    }

    if (show.type !== "TV Show" || !show.tmdbId) {
      return res.status(400).json({
        success: false,
        message: "This title does not have TV show metadata.",
      });
    }

    const token = process.env.TMDB_READ_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        success: false,
        message: "TMDB is not configured on the server.",
      });
    }

    const response = await axios.get(
      `https://api.themoviedb.org/3/tv/${show.tmdbId}/season/${parsedSeasonNumber}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        params: {
          language: "en-US",
        },
      }
    );

    return res.status(200).json({
      success: true,
      season: response.data,
      episodes: response.data.episodes || [],
    });
  } catch (error) {
    next(error);
  }
};

exports.syncTvSeasonEpisodes = async (req, res) => {
  try {
    const { id, seasonNumber } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid TV show ID.",
      });
    }

    const season = Number(seasonNumber);

    if (!Number.isInteger(season) || season < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid season number.",
      });
    }

    const show = await Movie.findById(id);

    if (!show || show.type !== "TV Show" || !show.tmdbId) {
      return res.status(404).json({
        success: false,
        message: "TV show not found.",
      });
    }

    const token = process.env.TMDB_READ_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        success: false,
        message: "TMDB API token is not configured.",
      });
    }

    const response = await axios.get(
      `https://api.themoviedb.org/3/tv/${show.tmdbId}/season/${season}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        params: {
          language: "en-US",
        },
      }
    );

    const episodes = response.data.episodes || [];

    const operations = episodes.map((episode) => ({
      updateOne: {
        filter: {
          show: show._id,
          seasonNumber: season,
          episodeNumber: episode.episode_number,
        },
        update: {
          $set: {
            tmdbId: episode.id,
            title: episode.name,
            description: episode.overview || "",
            airDate: episode.air_date || "",
            runtime: episode.runtime || null,
            stillUrl: episode.still_path
              ? `https://image.tmdb.org/t/p/w500${episode.still_path}`
              : "",
          },
        },
        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await Episode.bulkWrite(operations);
    }

    const savedEpisodes = await Episode.find({
      show: show._id,
      seasonNumber: season,
    }).sort({ episodeNumber: 1 });

    return res.status(200).json({
      success: true,
      count: savedEpisodes.length,
      episodes: savedEpisodes,
    });
  } catch (error) {
    console.error("Failed to sync TV episodes:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to sync TV episodes.",
    });
  }
};


// POST /api/movies/sync-all-tv-episodes
exports.syncAllTvEpisodes = async (req, res) => {
  try {
    const token = process.env.TMDB_READ_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        success: false,
        message: "TMDB API token is not configured.",
      });
    }

    const shows = await Movie.find({
      type: "TV Show",
      tmdbId: { $exists: true, $ne: null },
    });

    const results = [];

    for (const show of shows) {
      try {
        const showResponse = await axios.get(
          `https://api.themoviedb.org/3/tv/${show.tmdbId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              accept: "application/json",
            },
            params: { language: "en-US" },
          }
        );

        const seasons = showResponse.data.seasons || [];
        let showEpisodeCount = 0;
        const seasonErrors = [];

        for (const seasonInfo of seasons) {
          const seasonNumber = seasonInfo.season_number;

          try {
            const seasonResponse = await axios.get(
              `https://api.themoviedb.org/3/tv/${show.tmdbId}/season/${seasonNumber}`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  accept: "application/json",
                },
                params: { language: "en-US" },
              }
            );

            const episodes = seasonResponse.data.episodes || [];

            const operations = episodes.map((episode) => ({
              updateOne: {
                filter: {
                  show: show._id,
                  seasonNumber,
                  episodeNumber: episode.episode_number,
                },
                update: {
                  $set: {
                    tmdbId: episode.id,
                    title: episode.name,
                    description: episode.overview || "",
                    airDate: episode.air_date || "",
                    runtime: episode.runtime || null,
                    stillUrl: episode.still_path
                      ? `https://image.tmdb.org/t/p/w500${episode.still_path}`
                      : "",
                  },
                },
                upsert: true,
              },
            }));

            if (operations.length > 0) {
              await Episode.bulkWrite(operations);
            }
            
            // Assign the default video only to episodes without one.
            await Episode.updateMany(
              {
                show: show._id,
                seasonNumber,
                $or: [
                  { videoUrl: { $exists: false } },
                  { videoUrl: null },
                  { videoUrl: "" },
                ],
              },
              {
                $set: {
                  videoUrl: "/videos/tv/test/test-episode.mp4",
                },
              }
            );

            showEpisodeCount += episodes.length;
          } catch (error) {
            console.error(
              `Failed to sync ${show.title}, season ${seasonNumber}:`,
              error.message
            );

            seasonErrors.push(seasonNumber);
          }
        }

        results.push({
          show: show.title,
          seasons: seasons.length,
          episodesSynced: showEpisodeCount,
          failedSeasons: seasonErrors,
        });
      } catch (error) {
        console.error(`Failed to sync ${show.title}:`, error.message);

        results.push({
          show: show.title,
          episodesSynced: 0,
          error: "Unable to retrieve show metadata from TMDB.",
        });
      }
    }

    return res.status(200).json({
      success: true,
      showsProcessed: shows.length,
      results,
    });
  } catch (error) {
    console.error("Failed to sync TV shows:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to sync TV shows.",
    });
  }
};

// PATCH /api/movies/:id/episodes/:episodeId/video
exports.updateEpisodeVideo = async (req, res, next) => {
  try {
    const mongoose = require("mongoose");
    const { id, episodeId } = req.params;
    const { videoUrl } = req.body;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(episodeId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID.",
      });
    }

    if (
      typeof videoUrl !== "string" ||
      !videoUrl.startsWith("/videos/tv/")
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid local TV video path is required.",
      });
    }

    const episode = await Episode.findOneAndUpdate(
      { _id: episodeId, show: id },
      { $set: { videoUrl } },
      { new: true, runValidators: true }
    );

    if (!episode) {
      return res.status(404).json({
        success: false,
        message: "Episode not found.",
      });
    }

    return res.status(200).json({
      success: true,
      episode,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/movies/:id/seasons/:seasonNumber/episodes
exports.getSavedTvSeasonEpisodes = async (req, res, next) => {
  try {
    const { id, seasonNumber } = req.params;
    const season = Number(seasonNumber);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid TV show ID.",
      });
    }

    if (!Number.isInteger(season) || season < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid season number.",
      });
    }

    const show = await Movie.findById(id);

    if (!show || show.type !== "TV Show") {
      return res.status(404).json({
        success: false,
        message: "TV show not found.",
      });
    }

    const episodes = await Episode.find({
      show: show._id,
      seasonNumber: season,
    }).sort({ episodeNumber: 1 });

    return res.status(200).json({
      success: true,
      count: episodes.length,
      episodes,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/movies/episodes/:episodeId
exports.getEpisodeById = async (req, res, next) => {
  try {
    const { episodeId } = req.params;

    if (!mongoose.isValidObjectId(episodeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid episode ID.",
      });
    }

    const episode = await Episode.findById(episodeId).populate("show");

    if (!episode) {
      return res.status(404).json({
        success: false,
        message: "Episode not found.",
      });
    }

    return res.status(200).json({
      success: true,
      episode,
    });
  } catch (error) {
    next(error);
  }
};
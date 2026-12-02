
const express = require("express");
const movieController = require("../controllers/movie.controller");

const router = express.Router();

router.get("/", movieController.getMovies);

router.post(
    "/sync-all-tv-episodes",
    movieController.syncAllTvEpisodes
  );

router.get("/:id/seasons", movieController.getTvSeasons);

router.get(
  "/:id/seasons/:seasonNumber",
  movieController.getTvSeasonEpisodes
);

router.post(
    "/:id/seasons/:seasonNumber/sync",
    movieController.syncTvSeasonEpisodes
  );

router.patch(
"/:id/episodes/:episodeId/video",
movieController.updateEpisodeVideo
);

router.get(
    "/:id/seasons/:seasonNumber/episodes",
    movieController.getSavedTvSeasonEpisodes
  );

router.get(
"/episodes/:episodeId",
movieController.getEpisodeById
);

router.get("/:id", movieController.getMovieById);

module.exports = router;

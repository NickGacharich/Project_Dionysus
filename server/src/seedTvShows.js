
require("dotenv").config({
    path: require("path").resolve(__dirname, "../.env"),
  });
  
  const mongoose = require("mongoose");
  const axios = require("axios");
  const connectDB = require("./config/database");
  const Movie = require("./models/Movie");
  
  const TMDB_BASE_URL = "https://api.themoviedb.org/3";
  const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";
  const TMDB_TOKEN = process.env.TMDB_READ_ACCESS_TOKEN;
  
  // These are catalog entries. Episodes are not playable yet.
  const tvShowsToImport = [
    { title: "Breaking Bad", year: 2008 },
    { title: "The Last of Us", year: 2023 },
    { title: "The Boys", year: 2019 },
    { title: "Stranger Things", year: 2016 },
    { title: "Game of Thrones", year: 2011 },
    { title: "The Walking Dead", year: 2010 },
    { title: "Better Call Saul", year: 2015 },
    { title: "The Sopranos", year: 1999 },
    { title: "The Wire", year: 2002 },
    { title: "Dexter", year: 2006 },
    { title: "Peaky Blinders", year: 2013 },
    { title: "Sherlock", year: 2010 },
    { title: "Dark", year: 2017 },
    { title: "Lost", year: 2004 },
    { title: "The Mandalorian", year: 2019 },
    { title: "House of the Dragon", year: 2022 },
    { title: "The Witcher", year: 2019 },
    { title: "Arcane", year: 2021 },
    { title: "Black Mirror", year: 2011 },
    { title: "Invincible", year: 2021 },
  ];
  
  const tmdb = axios.create({
    baseURL: TMDB_BASE_URL,
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      accept: "application/json",
    },
  });
  
  function getImageUrl(path, size) {
    if (!path) return "";
    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
  }
  
  async function searchTvShow(title, year) {
    const response = await tmdb.get("/search/tv", {
      params: {
        query: title,
        first_air_date_year: year,
        include_adult: false,
        language: "en-US",
      },
    });
  
    const results = response.data.results || [];
  
    const exactMatch = results.find((show) => {
      const showYear = show.first_air_date
        ? Number(show.first_air_date.substring(0, 4))
        : null;
  
      return (
        show.name.toLowerCase() === title.toLowerCase() &&
        showYear === year
      );
    });
  
    return (
      exactMatch ||
      results.find((show) => {
        const showYear = show.first_air_date
          ? Number(show.first_air_date.substring(0, 4))
          : null;
  
        return showYear === year;
      }) ||
      null
    );
  }
  
  async function getTvShowDetails(tmdbId) {
    const response = await tmdb.get(`/tv/${tmdbId}`, {
      params: { language: "en-US" },
    });
  
    return response.data;
  }
  
  async function importTvShow(showInfo) {
    const searchResult = await searchTvShow(
      showInfo.title,
      showInfo.year
    );
  
    if (!searchResult) {
      console.log(`NOT FOUND: ${showInfo.title}`);
      return "notFound";
    }
  
    // Use the TMDB ID to avoid importing the same show twice.
    const existingShow = await Movie.findOne({
      tmdbId: searchResult.id,
      type: "TV Show",
    });
  
    if (existingShow) {
      console.log(`SKIPPED: ${showInfo.title} already exists.`);
      return "skipped";
    }
  
    console.log(`Importing: ${showInfo.title}...`);
  
    const details = await getTvShowDetails(searchResult.id);
  
    const show = {
      title: details.name,
      description:
        details.overview || "No TV show description available.",
      releaseYear: details.first_air_date
        ? Number(details.first_air_date.substring(0, 4))
        : showInfo.year,
      genres: (details.genres || []).map((genre) => genre.name),
      posterUrl: getImageUrl(details.poster_path, "w500"),
      backdropUrl: getImageUrl(details.backdrop_path, "w780"),
  
      // Episodes will be implemented separately.
      videoUrl: "",
  
      rating: details.vote_average
        ? Math.round(details.vote_average * 10) / 10
        : 0,
  
      type: "TV Show",
      tmdbId: details.id,
    };
  
    await Movie.create(show);
  
    console.log(`ADDED: ${show.title} (${show.releaseYear})`);
    return "added";
  }
  
  async function seedTvShows() {
    if (!TMDB_TOKEN) {
      throw new Error(
        "TMDB_READ_ACCESS_TOKEN is missing from server/.env"
      );
    }
  
    let added = 0;
    let skipped = 0;
    let notFound = 0;
    let failed = 0;
  
    try {
      await connectDB();
  
      console.log("\nStarting Project Dionysus TV show import...\n");
  
      for (const show of tvShowsToImport) {
        try {
          const result = await importTvShow(show);
  
          if (result === "added") added++;
          if (result === "skipped") skipped++;
          if (result === "notFound") notFound++;
        } catch (error) {
          failed++;
  
          console.error(
            `FAILED: ${show.title} - ${
              error.response?.data?.status_message || error.message
            }`
          );
        }
      }
  
      console.log("\n========== TV SHOW IMPORT SUMMARY ==========");
      console.log(`Added:     ${added}`);
      console.log(`Skipped:   ${skipped}`);
      console.log(`Not found: ${notFound}`);
      console.log(`Failed:    ${failed}`);
      console.log("============================================\n");
  
      const totalShows = await Movie.countDocuments({
        type: "TV Show",
      });
  
      console.log(`Total TV shows in Dionysus: ${totalShows}`);
    } catch (error) {
      console.error("TV show seeding failed:", error.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
  
  seedTvShows();
  
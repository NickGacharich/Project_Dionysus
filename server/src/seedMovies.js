
require("dotenv").config({
  path: require("path").resolve(__dirname, ".env"),
});

const mongoose = require("mongoose");
const axios = require("axios");
const connectDB = require("./config/database");
const Movie = require("./models/Movie");

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

const TMDB_TOKEN = process.env.TMDB_READ_ACCESS_TOKEN;

const TEST_VIDEO_URL = "http://localhost:5000/videos/big-buck-bunny.mp4";

// The 40 movies to import.
const moviesToImport = [
  // ACTION
  { title: "John Wick", year: 2014 },
  { title: "Gladiator", year: 2000 },
  { title: "Mad Max: Fury Road", year: 2015 },
  { title: "Die Hard", year: 1988 },
  { title: "Mission: Impossible - Fallout", year: 2018 },

  // ADVENTURE
  { title: "The Lord of the Rings: The Fellowship of the Ring", year: 2001 },
  { title: "Pirates of the Caribbean: The Curse of the Black Pearl", year: 2003 },
  { title: "Jurassic Park", year: 1993 },
  { title: "The Mummy", year: 1999 },
  { title: "The Revenant", year: 2015 },

  // COMEDY
  { title: "Superbad", year: 2007 },
  { title: "The Hangover", year: 2009 },
  { title: "Groundhog Day", year: 1993 },
  { title: "Step Brothers", year: 2008 },
  { title: "The Grand Budapest Hotel", year: 2014 },

  // DRAMA
  { title: "Fight Club", year: 1999 },
  { title: "The Shawshank Redemption", year: 1994 },
  { title: "Whiplash", year: 2014 },
  { title: "Good Will Hunting", year: 1997 },
  { title: "The Green Mile", year: 1999 },

  // FANTASY
  { title: "Harry Potter and the Sorcerer's Stone", year: 2001 },
  { title: "Pan's Labyrinth", year: 2006 },
  { title: "The Hobbit: An Unexpected Journey", year: 2012 },
  { title: "Stardust", year: 2007 },
  { title: "Doctor Strange", year: 2016 },

  // HORROR
  { title: "The Conjuring", year: 2013 },
  { title: "Hereditary", year: 2018 },
  { title: "The Shining", year: 1980 },
  { title: "A Nightmare on Elm Street", year: 1984 },
  { title: "Get Out", year: 2017 },

  // SCI-FI
  { title: "Blade Runner 2049", year: 2017 },
  { title: "Arrival", year: 2016 },
  { title: "Ex Machina", year: 2014 },
  { title: "Alien", year: 1979 },
  { title: "Edge of Tomorrow", year: 2014 },

  // THRILLER
  { title: "Se7en", year: 1995 },
  { title: "Gone Girl", year: 2014 },
  { title: "Shutter Island", year: 2010 },
  { title: "Prisoners", year: 2013 },
  { title: "Nightcrawler", year: 2014 },
];

// Make authenticated requests to TMDB.
const tmdb = axios.create({
  baseURL: TMDB_BASE_URL,
  timeout: 15000,
  headers: {
    Authorization: `Bearer ${TMDB_TOKEN}`,
    accept: "application/json",
  },
});

// Find a movie using its title and release year.
async function searchMovie(title, year) {
  const response = await tmdb.get("/search/movie", {
    params: {
      query: title,
      year,
      include_adult: false,
      language: "en-US",
    },
  });

  const results = response.data.results || [];

  // Prefer an exact title and release-year match.
  const exactMatch = results.find((movie) => {
    const movieYear = movie.release_date
      ? Number(movie.release_date.substring(0, 4))
      : null;

    return (
      movie.title.toLowerCase() === title.toLowerCase() &&
      movieYear === year
    );
  });

  // Otherwise use the closest search result from that year.
  return (
    exactMatch ||
    results.find((movie) => {
      const movieYear = movie.release_date
        ? Number(movie.release_date.substring(0, 4))
        : null;

      return movieYear === year;
    }) ||
    null
  );
}

// Retrieve full movie information from TMDB.
async function getMovieDetails(tmdbId) {
  const response = await tmdb.get(`/movie/${tmdbId}`, {
    params: {
      language: "en-US",
    },
  });

  return response.data;
}

// Convert a TMDB image path into a usable image URL.
function getImageUrl(path, size) {
  if (!path) return "";

  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

// Import a single movie.
async function importMovie(movieInfo) {
  // Check MongoDB first so existing movies are preserved.
  const existingMovie = await Movie.findOne({
    title: new RegExp(
      `^${movieInfo.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      "i"
    ),
  });

  if (existingMovie) {
    console.log(`SKIPPED: ${movieInfo.title} already exists.`);
    return "skipped";
  }

  console.log(`Searching TMDB: ${movieInfo.title}...`);

  const searchResult = await searchMovie(
    movieInfo.title,
    movieInfo.year
  );

  if (!searchResult) {
    console.log(`NOT FOUND: ${movieInfo.title}`);
    return "notFound";
  }

  const details = await getMovieDetails(searchResult.id);

  const movie = {
    title: details.title,
    description:
      details.overview || "No movie description available.",
    releaseYear: details.release_date
      ? Number(details.release_date.substring(0, 4))
      : movieInfo.year,
    genres: (details.genres || []).map((genre) => genre.name),
    posterUrl: getImageUrl(details.poster_path, "w500"),
    backdropUrl: getImageUrl(details.backdrop_path, "w780"),
    videoUrl: TEST_VIDEO_URL,
    rating: details.vote_average
      ? Math.round(details.vote_average * 10) / 10
      : 0,
  };

  await Movie.create(movie);

  console.log(`ADDED: ${movie.title} (${movie.releaseYear})`);

  return "added";
}

// Main seeding function.
async function seedMovies() {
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

    console.log("\nStarting Project Dionysus movie import...\n");

    for (const movie of moviesToImport) {
      try {
        const result = await importMovie(movie);

        if (result === "added") added++;
        if (result === "skipped") skipped++;
        if (result === "notFound") notFound++;
      } catch (error) {
        failed++;

        console.error(
          `FAILED: ${movie.title} - ${
            error.response?.data?.status_message || error.message
          }`
        );
      }
    }

    console.log("\n========== IMPORT SUMMARY ==========");
    console.log(`Added:    ${added}`);
    console.log(`Skipped:  ${skipped}`);
    console.log(`Not found: ${notFound}`);
    console.log(`Failed:   ${failed}`);
    console.log("====================================\n");

    const totalMovies = await Movie.countDocuments();

    console.log(`Total movies in Dionysus: ${totalMovies}`);
  } catch (error) {
    console.error("Movie seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMovies();

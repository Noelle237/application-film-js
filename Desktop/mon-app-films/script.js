// Configuration API
const options = {
    method: "GET",
    headers: {
        accept: "application/json",
        Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI2NzZjMmE2NTlmOTEyMTIxMjc0NDA2ZmIzMzNmNDE1ZSIsIm5iZiI6MTc0NDM2NTA0Ni42MTc5OTk4LCJzdWIiOiI2N2Y4ZTVmNjdmNzBhYzFhMjFkOTM5MzYiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.oz0I7aaM8_A5m7PQz8R1rM_-e5YvcbhT8kFjHa0dL6s"
    }
};

// Variables globales
const genreButtons = document.getElementById("genreButtons");
const searchInput = document.getElementById("search");
const movieList = document.getElementById("movieList");
const movieDialog = document.getElementById("movieDialog");
const imageBaseUrl = "https://image.tmdb.org/t/p/w500/";

let currentGenre = '';
let favorites = JSON.parse(localStorage.getItem('movieFavorites') || '[]');
let allGenres = {};

// Fonction pour récupérer les genres
async function getGenres() {
    try {
        const response = await fetch("https://api.themoviedb.org/3/genre/movie/list?language=fr", options);
        const data = await response.json();
        
        // Stocker les genres pour utilisation ultérieure
        data.genres.forEach(genre => {
            allGenres[genre.id] = genre.name;
        });

        data.genres.forEach(genre => {
            const button = document.createElement("button");
            button.className = "genreButton";
            button.textContent = genre.name;
            button.dataset.genreId = genre.id;
            button.addEventListener("click", () => {
                // Gérer l'état actif des boutons
                document.querySelectorAll('.genreButton').forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                currentGenre = genre.id;
                getMovies(genre.id);
            });
            genreButtons.appendChild(button);
        });
    } catch (error) {
        console.error("Erreur lors de la récupération des genres :", error);
    }
}

// Fonction pour récupérer les films
async function getMovies(genreId = '', showFavorites = false) {
    const searchQuery = searchInput.value.trim();
    
    if (showFavorites) {
        displayFavorites();
        return;
    }

    try {
        movieList.innerHTML = '<div class="loading">Chargement des films...</div>';
        
        let url;
        if (searchQuery) {
            url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(searchQuery)}&language=fr`;
        } else {
            url = `https://api.themoviedb.org/3/discover/movie?language=fr&sort_by=popularity.desc`;
            if (genreId) {
                url += `&with_genres=${genreId}`;
            }
        }

        const response = await fetch(url, options);
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            displayMovies(data.results);
        } else {
            movieList.innerHTML = '<div class="error">Aucun film trouvé</div>';
        }
    } catch (error) {
        console.error("Erreur lors de la récupération des films :", error);
        movieList.innerHTML = '<div class="error">Erreur lors du chargement des films</div>';
    }
}

// Fonction pour afficher les films
function displayMovies(movies) {
    movieList.innerHTML = '';
    
    movies.forEach(movie => {
        const movieItem = document.createElement("div");
        movieItem.className = "movieItem";
        
        const isFavorite = favorites.some(fav => fav.id === movie.id);
        
        movieItem.innerHTML = `
            <button class="favoriteBtn ${isFavorite ? 'active' : ''}" data-movie-id="${movie.id}">
                ${isFavorite ? '❤️' : '🤍'}
            </button>
            <img src="${movie.poster_path ? imageBaseUrl + movie.poster_path : 'https://via.placeholder.com/300x450?text=Pas+d\'image'}" 
                 alt="${movie.title}" loading="lazy">
            <div class="movieInfo">
                <div class="movieTitle">${movie.title}</div>
                <div class="movieRating">⭐ ${movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}/10</div>
            </div>
        `;
        
        // Event listener pour ouvrir le dialog
        movieItem.addEventListener("click", (e) => {
            if (!e.target.classList.contains('favoriteBtn')) {
                showMovieDetails(movie.id);
            }
        });
        
        // Event listener pour le bouton favori
        const favoriteBtn = movieItem.querySelector('.favoriteBtn');
        favoriteBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(movie);
        });
        
        movieList.appendChild(movieItem);
    });
}

// Fonction pour afficher les favoris
function displayFavorites() {
    if (favorites.length === 0) {
        movieList.innerHTML = '<div class="error">Aucun film dans vos favoris</div>';
        return;
    }
    displayMovies(favorites);
}

// Fonction pour gérer les favoris
function toggleFavorite(movie) {
    const existingIndex = favorites.findIndex(fav => fav.id === movie.id);
    
    if (existingIndex > -1) {
        favorites.splice(existingIndex, 1);
    } else {
        favorites.push(movie);
    }
    
    localStorage.setItem('movieFavorites', JSON.stringify(favorites));
    
    // Mettre à jour l'affichage
    const favoriteBtn = document.querySelector(`[data-movie-id="${movie.id}"]`);
    if (favoriteBtn) {
        const isFavorite = favorites.some(fav => fav.id === movie.id);
        favoriteBtn.textContent = isFavorite ? '❤️' : '🤍';
        favoriteBtn.classList.toggle('active', isFavorite);
    }
}

// Fonction pour afficher les détails d'un film
async function showMovieDetails(movieId) {
    try {
        const response = await fetch(
            `https://api.themoviedb.org/3/movie/${movieId}?language=fr&append_to_response=credits`,
            options
        );
        const movieDetails = await response.json();
        
        // Remplir le dialog avec les détails
        document.getElementById('dialogImage').src = movieDetails.poster_path 
            ? imageBaseUrl + movieDetails.poster_path 
            : 'https://via.placeholder.com/300x450?text=Pas+d\'image';
        document.getElementById('dialogTitle').textContent = movieDetails.title;
        document.getElementById('dialogRating').textContent = `⭐ ${movieDetails.vote_average ? movieDetails.vote_average.toFixed(1) : 'N/A'}/10`;
        document.getElementById('dialogYear').textContent = movieDetails.release_date ? new Date(movieDetails.release_date).getFullYear() : 'Année inconnue';
        document.getElementById('dialogRuntime').textContent = movieDetails.runtime ? `${movieDetails.runtime} min` : 'Durée inconnue';
        document.getElementById('dialogOverview').textContent = movieDetails.overview || 'Aucune description disponible';
        
        // Genres
        const genresContainer = document.getElementById('dialogGenres');
        genresContainer.innerHTML = '<strong>Genres:</strong> ';
        if (movieDetails.genres && movieDetails.genres.length > 0) {
            movieDetails.genres.forEach(genre => {
                const genreTag = document.createElement('span');
                genreTag.className = 'genre-tag';
                genreTag.textContent = genre.name;
                genresContainer.appendChild(genreTag);
            });
        } else {
            genresContainer.innerHTML += '<span>Aucun genre disponible</span>';
        }
        
        // Réalisateur
        const castContainer = document.getElementById('dialogCast');
        let directorInfo = '';
        
        if (movieDetails.credits && movieDetails.credits.crew) {
            const director = movieDetails.credits.crew.find(person => person.job === 'Director');
            if (director) {
                directorInfo = `<div class="director-info"><strong>Réalisé par:</strong> ${director.name}</div>`;
            }
        }
        
        // Cast avec photos
        castContainer.innerHTML = directorInfo + '<strong>Acteurs principaux:</strong><div class="cast-list"></div>';
        const castList = castContainer.querySelector('.cast-list');
        
        if (movieDetails.credits && movieDetails.credits.cast && movieDetails.credits.cast.length > 0) {
            movieDetails.credits.cast.slice(0, 8).forEach(actor => {
                const castMember = document.createElement('div');
                castMember.className = 'cast-member';
                
                const actorImage = actor.profile_path 
                    ? `${imageBaseUrl}${actor.profile_path}`
                    : 'https://via.placeholder.com/60x60/cccccc/666666?text=?';
                
                castMember.innerHTML = `
                    <img src="${actorImage}" alt="${actor.name}" loading="lazy">
                    <div class="cast-member-name">${actor.name}</div>
                    <div class="cast-member-character">${actor.character || ''}</div>
                `;
                
                castList.appendChild(castMember);
            });
        } else {
            castList.innerHTML = '<span>Informations sur le cast non disponibles</span>';
        }
        
        // Bouton favori du dialog
        const dialogFavoriteBtn = document.getElementById('dialogFavoriteBtn');
        const isFavorite = favorites.some(fav => fav.id === movieDetails.id);
        dialogFavoriteBtn.textContent = isFavorite ? '💔 Retirer des favoris' : '❤️ Ajouter aux favoris';
        dialogFavoriteBtn.onclick = () => {
            toggleFavorite(movieDetails);
            const newIsFavorite = favorites.some(fav => fav.id === movieDetails.id);
            dialogFavoriteBtn.textContent = newIsFavorite ? '💔 Retirer des favoris' : '❤️ Ajouter aux favoris';
        };
        
        // Ouvrir le dialog
        movieDialog.showModal();
        
    } catch (error) {
        console.error("Erreur lors de la récupération des détails du film :", error);
        alert("Erreur lors du chargement des détails du film");
    }
}

// Event listeners
document.getElementById("searchBtn").addEventListener("click", () => {
    currentGenre = '';
    document.querySelectorAll('.genreButton').forEach(btn => btn.classList.remove('active'));
    getMovies();
});

searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        currentGenre = '';
        document.querySelectorAll('.genreButton').forEach(btn => btn.classList.remove('active'));
        getMovies();
    }
});

document.getElementById("favoritesBtn").addEventListener("click", () => {
    currentGenre = '';
    searchInput.value = '';
    document.querySelectorAll('.genreButton').forEach(btn => btn.classList.remove('active'));
    getMovies('', true);
});

document.getElementById("dialogCloseBtn").addEventListener("click", () => {
    movieDialog.close();
});

// Fermer le dialog en cliquant sur le backdrop
movieDialog.addEventListener("click", (e) => {
    if (e.target === movieDialog) {
        movieDialog.close();
    }
});

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
    getGenres();
    getMovies(); // Charger les films populaires au démarrage
});
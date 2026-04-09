const searchForm = document.getElementById("searchForm");
const usernameInput = document.getElementById("usernameInput");
const messageEl = document.getElementById("message");
const resultEl = document.getElementById("result");
const themeToggleEl = document.getElementById("themeToggle");

const avatarEl = document.getElementById("avatar");
const nameEl = document.getElementById("name");
const usernameEl = document.getElementById("username");
const bioEl = document.getElementById("bio");
const reposCountEl = document.getElementById("reposCount");
const followersEl = document.getElementById("followers");
const followingEl = document.getElementById("following");
const profileLinkEl = document.getElementById("profileLink");
const reposListEl = document.getElementById("reposList");
const repoSummaryEl = document.getElementById("repoSummary");

const minStarsEl = document.getElementById("minStars");
const minForksEl = document.getElementById("minForks");
const languageFilterEl = document.getElementById("languageFilter");
const prevPageEl = document.getElementById("prevPage");
const nextPageEl = document.getElementById("nextPage");
const pageInfoEl = document.getElementById("pageInfo");

const ITEMS_PER_PAGE = 6;
const MAX_REPO_PAGES = 10;

let allRepos = [];
let filteredRepos = [];
let currentPage = 1;

initializeTheme();
setupRepoControls();

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();
  if (!username) {
    setMessage("Ingresa un nombre de usuario.", true);
    hideResult();
    return;
  }

  setMessage("Buscando perfil...");
  hideResult();
  clearReposUi();

  try {
    const userResponse = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}`
    );

    if (userResponse.status === 404) {
      throw new Error("Usuario no encontrado.");
    }

    if (!userResponse.ok) {
      throw new Error("No se pudo obtener la informacion del usuario.");
    }

    const userData = await userResponse.json();
    const reposData = await fetchAllRepos(username);

    renderUser(userData);
    allRepos = reposData;
    updateLanguageOptions(allRepos);
    applyFilters();

    showResult();
    setMessage("Perfil cargado correctamente.");
  } catch (error) {
    setMessage(error.message || "Ocurrio un error inesperado.", true);
    hideResult();
  }
});

function setMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.classList.toggle("error", isError);
}

function initializeTheme() {
  const savedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

  setTheme(initialTheme);

  themeToggleEl.addEventListener("click", () => {
    const current = document.body.dataset.theme === "dark" ? "dark" : "light";
    const nextTheme = current === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("theme", nextTheme);
  });
}

function setTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggleEl.textContent = theme === "dark" ? "Modo claro" : "Modo oscuro";
}

function setupRepoControls() {
  minStarsEl.addEventListener("input", () => {
    currentPage = 1;
    applyFilters();
  });

  minForksEl.addEventListener("input", () => {
    currentPage = 1;
    applyFilters();
  });

  languageFilterEl.addEventListener("change", () => {
    currentPage = 1;
    applyFilters();
  });

  prevPageEl.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderReposPage();
    }
  });

  nextPageEl.addEventListener("click", () => {
    const totalPages = getTotalPages();
    if (currentPage < totalPages) {
      currentPage += 1;
      renderReposPage();
    }
  });
}

async function fetchAllRepos(username) {
  const repos = [];

  for (let page = 1; page <= MAX_REPO_PAGES; page += 1) {
    const url = `https://api.github.com/users/${encodeURIComponent(
      username
    )}/repos?sort=updated&per_page=100&page=${page}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("No se pudieron obtener los repositorios.");
    }

    const pageRepos = await response.json();
    repos.push(...pageRepos);

    if (pageRepos.length < 100) {
      break;
    }
  }

  return repos;
}

function renderUser(user) {
  avatarEl.src = user.avatar_url;
  avatarEl.alt = `Avatar de ${user.login}`;
  nameEl.textContent = user.name || "Sin nombre";
  usernameEl.textContent = `@${user.login}`;
  bioEl.textContent = user.bio || "Este usuario no tiene biografia publica.";
  reposCountEl.textContent = user.public_repos;
  followersEl.textContent = user.followers;
  followingEl.textContent = user.following;
  profileLinkEl.href = user.html_url;
}

function applyFilters() {
  const minStars = Number(minStarsEl.value) || 0;
  const minForks = Number(minForksEl.value) || 0;
  const selectedLanguage = languageFilterEl.value;

  filteredRepos = allRepos.filter((repo) => {
    const language = repo.language || "Sin lenguaje";
    const languageMatch = selectedLanguage === "all" || language === selectedLanguage;

    return (
      repo.stargazers_count >= minStars &&
      repo.forks_count >= minForks &&
      languageMatch
    );
  });

  renderReposPage();
}

function renderReposPage() {
  const totalPages = getTotalPages();
  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const pageRepos = filteredRepos.slice(start, end);

  reposListEl.innerHTML = "";

  if (!pageRepos.length) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "No hay repositorios que cumplan los filtros.";
    emptyItem.style.animation = "none";
    emptyItem.style.opacity = "1";
    emptyItem.style.transform = "none";
    reposListEl.appendChild(emptyItem);
    updatePagination(1, 1);
    repoSummaryEl.textContent = `0 de ${allRepos.length} repos`;
    return;
  }

  pageRepos.forEach((repo, index) => {
    const item = document.createElement("li");
    const link = document.createElement("a");

    link.href = repo.html_url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = repo.name;

    item.appendChild(link);

    if (repo.description) {
      item.append(` - ${repo.description}`);
    }

    item.append(` | ${repo.stargazers_count} estrellas | ${repo.forks_count} forks`);
    item.style.animationDelay = `${index * 70}ms`;

    reposListEl.appendChild(item);
  });

  updatePagination(currentPage, totalPages);
  repoSummaryEl.textContent = `${filteredRepos.length} de ${allRepos.length} repos`;
}

function updateLanguageOptions(repos) {
  const languages = new Set();

  repos.forEach((repo) => {
    if (repo.language) {
      languages.add(repo.language);
    }
  });

  const sorted = Array.from(languages).sort((a, b) => a.localeCompare(b));
  const currentValue = languageFilterEl.value;

  languageFilterEl.innerHTML = '<option value="all">Todos</option>';
  sorted.forEach((language) => {
    const option = document.createElement("option");
    option.value = language;
    option.textContent = language;
    languageFilterEl.appendChild(option);
  });

  languageFilterEl.value = sorted.includes(currentValue) ? currentValue : "all";
}

function updatePagination(page, totalPages) {
  pageInfoEl.textContent = `Pagina ${page} de ${totalPages}`;
  prevPageEl.disabled = page <= 1;
  nextPageEl.disabled = page >= totalPages;
}

function getTotalPages() {
  return Math.max(1, Math.ceil(filteredRepos.length / ITEMS_PER_PAGE));
}

function clearReposUi() {
  allRepos = [];
  filteredRepos = [];
  currentPage = 1;
  reposListEl.innerHTML = "";
  repoSummaryEl.textContent = "";
  updatePagination(1, 1);
  minStarsEl.value = "0";
  minForksEl.value = "0";
  languageFilterEl.innerHTML = '<option value="all">Todos</option>';
}

function hideResult() {
  resultEl.classList.add("hidden");
}

function showResult() {
  resultEl.classList.remove("hidden");
}

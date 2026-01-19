// DOM Elements
const unitToggle = document.getElementById('unitToggle');
const currentUnit = document.getElementById('currentUnit');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const searchDropdown = document.getElementById('searchDropdown');
const loadingState = document.getElementById('loadingState');
const searchProgressState = document.getElementById('searchProgressState');
const errorState = document.getElementById('errorState');
const retryBtn = document.getElementById('retryBtn');
const weatherContent = document.getElementById('weatherContent');

// Weather display elements
const locationName = document.getElementById('locationName');
const currentDate = document.getElementById('currentDate');
const currentTemp = document.getElementById('currentTemp');
const currentWeatherIcon = document.getElementById('currentWeatherIcon');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const precipitation = document.getElementById('precipitation');
const dailyForecast = document.getElementById('dailyForecast');
const hourlyForecast = document.getElementById('hourlyForecast');
const daySelector = document.getElementById('daySelector');

// App state
let isMetric = true;
let currentLocation = { name: "Lomé", country: "TOGO", lat: 6.1374800, lon: 1.2122700 };
let currentWeatherData = null;
let searchTimeout = null;

// Weather code mappings
const weatherIcons = {
    0: { icon: "fa-sun", color: "#f4a261", desc: "Clear sky" },
    1: { icon: "fa-sun", color: "#f4a261", desc: "Mainly clear" },
    2: { icon: "fa-cloud-sun", color: "#8ecae6", desc: "Partly cloudy" },
    3: { icon: "fa-cloud", color: "#adb5bd", desc: "Overcast" },
    45: { icon: "fa-smog", color: "#6c757d", desc: "Fog" },
    48: { icon: "fa-smog", color: "#6c757d", desc: "Rime fog" },
    51: { icon: "fa-cloud-rain", color: "#457b9d", desc: "Light drizzle" },
    53: { icon: "fa-cloud-rain", color: "#457b9d", desc: "Moderate drizzle" },
    55: { icon: "fa-cloud-rain", color: "#457b9d", desc: "Dense drizzle" },
    61: { icon: "fa-cloud-rain", color: "#1d3557", desc: "Slight rain" },
    63: { icon: "fa-cloud-showers-heavy", color: "#1d3557", desc: "Moderate rain" },
    65: { icon: "fa-cloud-showers-heavy", color: "#1d3557", desc: "Heavy rain" },
    71: { icon: "fa-snowflake", color: "#a2d2ff", desc: "Slight snow" },
    73: { icon: "fa-snowflake", color: "#a2d2ff", desc: "Moderate snow" },
    75: { icon: "fa-snowflake", color: "#a2d2ff", desc: "Heavy snow" },
    80: { icon: "fa-cloud-rain", color: "#457b9d", desc: "Rain showers" },
    81: { icon: "fa-cloud-showers-heavy", color: "#1d3557", desc: "Heavy rain showers" },
    82: { icon: "fa-cloud-showers-heavy", color: "#1d3557", desc: "Violent rain showers" },
    85: { icon: "fa-snowflake", color: "#a2d2ff", desc: "Snow showers" },
    86: { icon: "fa-snowflake", color: "#a2d2ff", desc: "Heavy snow showers" },
    95: { icon: "fa-bolt", color: "#7209b7", desc: "Thunderstorm" },
    96: { icon: "fa-bolt", color: "#7209b7", desc: "Thunderstorm with hail" },
    99: { icon: "fa-bolt", color: "#7209b7", desc: "Heavy thunderstorm with hail" }
};

// Day names
const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const monthNames = ["Jan", "Fev", "Mar", "Avr", "Mai", "Jui", "Jul", "Auo", "Sep", "Oct", "Nov", "Dec"];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Set up event listeners
    unitToggle.addEventListener('click', toggleUnits);
    searchInput.addEventListener('input', handleSearchInput);
    searchBtn.addEventListener('click', performSearch);
    retryBtn.addEventListener('click', retryLastAction);
    
    // Set current date
    updateDate();
    
    // Load default location weather
    loadWeatherData();
});

// Update current date display
function updateDate() {
    const now = new Date();
    const dayName = dayNames[now.getDay()];
    const month = monthNames[now.getMonth()];
    const date = now.getDate();
    const year = now.getFullYear();
    
    currentDate.textContent = `${dayName}, ${month} ${date}, ${year}`;
}

// Toggle between metric and imperial units
function toggleUnits() {
    isMetric = !isMetric;
    currentUnit.textContent = isMetric ? "°C" : "°F";
    
    // Update weather display with new units
    if (currentWeatherData) {
        updateWeatherDisplay(currentWeatherData);
    }
}

// Handle search input
function handleSearchInput(e) {
    const query = e.target.value.trim();
    
    // Clear previous timeout
    if (searchTimeout) {
        clearTimeout(searchTimeout);
    }
    
    // If query is empty, hide dropdown
    if (!query) {
        searchDropdown.classList.remove('active');
        return;
    }
    
    // Show search in progress
    showSearchProgress();
    
    // Debounce search
    searchTimeout = setTimeout(() => {
        performGeocodingSearch(query);
    }, 500);
}

// Perform geocoding search
async function performGeocodingSearch(query) {
    try {
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=fr&format=json`
        );
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            showSearchResults(data.results);
        } else {
            searchDropdown.innerHTML = '<div class="dropdown-item">No results found</div>';
            searchDropdown.classList.add('active');
        }
    } catch (error) {
        console.error("Geocoding error:", error);
        searchDropdown.innerHTML = '<div class="dropdown-item">Error searching locations</div>';
        searchDropdown.classList.add('active');
    }
}

// Show search results in dropdown
function showSearchResults(results) {
    searchDropdown.innerHTML = '';
    
    results.forEach(result => {
        const item = document.createElement('div');
        item.className = 'dropdown-item';
        item.innerHTML = `
            <div class="city-name">${result.name}</div>
            <div class="country-name">${result.country}</div>
        `;
        
        item.addEventListener('click', () => {
            selectLocation(result);
        });
        
        searchDropdown.appendChild(item);
    });
    
    searchDropdown.classList.add('active');
}

// Select location from dropdown
function selectLocation(location) {
    currentLocation = {
        name: location.name,
        country: location.country,
        lat: location.latitude,
        lon: location.longitude
    };
    
    searchInput.value = '';
    searchDropdown.classList.remove('active');
    
    // Load weather for selected location
    loadWeatherData();
}

// Perform search with button
function performSearch() {
    const query = searchInput.value.trim();
    if (query) {
        showSearchProgress();
        performGeocodingSearch(query);
    }
}

// Show search progress
function showSearchProgress() {
    searchProgressState.style.display = 'block';
    loadingState.style.display = 'none';
    errorState.style.display = 'none';
    weatherContent.style.display = 'none';
}

// Load weather data
async function loadWeatherData() {
    showLoading();
    
    try {
        const temperatureUnit = isMetric ? "celsius" : "fahrenheit";
        const windSpeedUnit = isMetric ? "kmh" : "mph";
        const precipitationUnit = isMetric ? "mm" : "inch";
        
        const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${currentLocation.lat}&longitude=${currentLocation.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&temperature_unit=${temperatureUnit}&wind_speed_unit=${windSpeedUnit}&precipitation_unit=${precipitationUnit}`;
        
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        currentWeatherData = data;
        
        // Update UI with weather data
        updateWeatherDisplay(data);
        
        // Show weather content
        showWeatherContent();
        
    } catch (error) {
        console.error("Error loading weather data:", error);
        showError();
    }
}

// Update weather display
function updateWeatherDisplay(data) {
    // Update location
    locationName.textContent = `${currentLocation.name}, ${currentLocation.country}`;
    
    // Update current weather
    const current = data.current;
    const weatherCode = current.weather_code;
    const weatherInfo = weatherIcons[weatherCode] || weatherIcons[0];
    
    // Update temperature
    const tempUnit = isMetric ? "°C" : "°F";
    const windUnit = isMetric ? " km/h" : " mph";
    const precipUnit = isMetric ? " mm" : " in";
    
    currentTemp.textContent = `${Math.round(current.temperature_2m)}${tempUnit}`;
    currentWeatherIcon.innerHTML = `<i class="fas ${weatherInfo.icon}"></i>`;
    currentWeatherIcon.style.color = weatherInfo.color;
    
    // Update weather details
    feelsLike.textContent = `${Math.round(current.apparent_temperature)}${tempUnit}`;
    humidity.textContent = `${current.relative_humidity_2m}%`;
    windSpeed.textContent = `${Math.round(current.wind_speed_10m)}${windUnit}`;
    precipitation.textContent = `${current.precipitation}${precipUnit}`;
    
    // Update daily forecast
    updateDailyForecast(data.daily);
    
    // Update hourly forecast
    updateHourlyForecast(data.hourly);
}

// Update daily forecast
function updateDailyForecast(dailyData) {
    dailyForecast.innerHTML = '';
    
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        const dayName = i === 0 ? "Today" : dayNames[date.getDay()];
        const weatherCode = dailyData.weather_code[i];
        const weatherInfo = weatherIcons[weatherCode] || weatherIcons[0];
        const tempMax = Math.round(dailyData.temperature_2m_max[i]);
        const tempMin = Math.round(dailyData.temperature_2m_min[i]);
        const tempUnit = isMetric ? "°" : "°";
        
        const dayCard = document.createElement('div');
        dayCard.className = 'day-card';
        dayCard.innerHTML = `
            <div class="day-name">${dayName}</div>
            <div class="day-icon" style="color: ${weatherInfo.color}">
                <i class="fas ${weatherInfo.icon}"></i>
            </div>
            <div class="day-temps">
                <span class="temp-high">${tempMax}${tempUnit}</span>
                <span class="temp-low">${tempMin}${tempUnit}</span>
            </div>
        `;
        
        dailyForecast.appendChild(dayCard);
    }
}

// Update hourly forecast
function updateHourlyForecast(hourlyData) {
    hourlyForecast.innerHTML = '';
    
    const now = new Date();
    const currentHour = now.getHours();
    const tempUnit = isMetric ? "°" : "°";
    
    // Show next 12 hours
    for (let i = 0; i < 12; i++) {
        const hourIndex = currentHour + i;
        const weatherCode = hourlyData.weather_code[hourIndex];
        const weatherInfo = weatherIcons[weatherCode] || weatherIcons[0];
        const temp = Math.round(hourlyData.temperature_2m[hourIndex]);
        
        let hourDisplay = "";
        if (i === 0) {
            hourDisplay = "Now";
        } else {
            const hour = (currentHour + i) % 24;
            hourDisplay = `${hour}:00`;
        }
        
        const hourCard = document.createElement('div');
        hourCard.className = 'hour-card';
        hourCard.innerHTML = `
            <div class="hour-time">${hourDisplay}</div>
            <div class="hour-icon" style="color: ${weatherInfo.color}">
                <i class="fas ${weatherInfo.icon}"></i>
            </div>
            <div class="hour-temp">${temp}${tempUnit}</div>
        `;
        
        hourlyForecast.appendChild(hourCard);
    }
}

// Show loading state
function showLoading() {
    loadingState.style.display = 'block';
    searchProgressState.style.display = 'none';
    errorState.style.display = 'none';
    weatherContent.style.display = 'none';
}

// Show weather content
function showWeatherContent() {
    loadingState.style.display = 'none';
    searchProgressState.style.display = 'none';
    errorState.style.display = 'none';
    weatherContent.style.display = 'block';
    
    // Add fade-in animation
    weatherContent.classList.add('fade-in');
    setTimeout(() => {
        weatherContent.classList.remove('fade-in');
    }, 500);
}

// Show error state
function showError() {
    loadingState.style.display = 'none';
    searchProgressState.style.display = 'none';
    errorState.style.display = 'block';
    weatherContent.style.display = 'none';
}

// Retry last action
function retryLastAction() {
    loadWeatherData();
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
        searchDropdown.classList.remove('active');
    }
});
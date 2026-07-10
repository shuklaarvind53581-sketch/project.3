const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const weatherCard = document.getElementById('weatherCard');
const statusMessage = document.getElementById('statusMessage');

function setStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle('error', isError);
}

function setLoading(isLoading) {
    searchBtn.disabled = isLoading;
    cityInput.disabled = isLoading;
    searchBtn.textContent = isLoading ? 'Searching...' : 'Search';
}

async function fetchJson(url, errorMessage) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(errorMessage);
    }

    return response.json();
}

async function getCoordinates(city) {
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const data = await fetchJson(geocodeUrl, 'Unable to look up that city. Please try another search.');

    if (!data.results || data.results.length === 0) {
        throw new Error('No matching city found. Try a different city name.');
    }

    return data.results[0];
}

async function getWeather(city) {
    try {
        setLoading(true);
        setStatus('Loading live weather data...');
        weatherCard.innerHTML = '<div class="weather-empty">Fetching the latest weather report...</div>';

        const location = await getCoordinates(city);

        const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
        forecastUrl.searchParams.set('latitude', location.latitude);
        forecastUrl.searchParams.set('longitude', location.longitude);
        forecastUrl.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m');
        forecastUrl.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,weather_code');
        forecastUrl.searchParams.set('timezone', 'auto');

        const data = await fetchJson(forecastUrl.toString(), 'Unable to load weather data right now. Please try again.');
        displayWeather(location, data);
        setStatus(`Live weather for ${location.name}${location.admin1 ? `, ${location.admin1}` : ''}.`);
    } catch (error) {
        weatherCard.innerHTML = `<div class="weather-empty"><p class="error">${error.message}</p></div>`;
        setStatus(error.message, true);
    } finally {
        setLoading(false);
    }
}

function weatherDescription(code) {
    const descriptions = {
        0: 'Clear sky',
        1: 'Mainly clear',
        2: 'Partly cloudy',
        3: 'Overcast',
        45: 'Fog',
        48: 'Depositing rime fog',
        51: 'Light drizzle',
        53: 'Moderate drizzle',
        55: 'Dense drizzle',
        61: 'Light rain',
        63: 'Moderate rain',
        65: 'Heavy rain',
        71: 'Light snow',
        73: 'Moderate snow',
        75: 'Heavy snow',
        80: 'Rain showers',
        81: 'Heavy showers',
        82: 'Violent showers',
        95: 'Thunderstorm',
        96: 'Thunderstorm with hail',
        99: 'Thunderstorm with heavy hail',
    };

    return descriptions[code] || 'Unknown conditions';
}

function formatDay(dateString) {
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(dateString));
}

function displayWeather(location, data) {
    const { current, daily } = data;

    weatherCard.innerHTML = `
        <div class="weather-header">
            <div>
                <h2 class="location-name">${location.name}</h2>
                <p class="location-meta">${[location.admin1, location.country].filter(Boolean).join(', ')}</p>
            </div>
            <p class="condition">${weatherDescription(current.weather_code)}</p>
        </div>

        <div class="metrics">
            <article class="metric">
                <p class="metric-label">Temperature</p>
                <p class="metric-value">${Math.round(current.temperature_2m)}°C</p>
                <p class="metric-subtext">Feels like ${Math.round(current.apparent_temperature)}°C</p>
            </article>

            <article class="metric">
                <p class="metric-label">Humidity</p>
                <p class="metric-value">${current.relative_humidity_2m}%</p>
                <p class="metric-subtext">Current air moisture level</p>
            </article>

            <article class="metric">
                <p class="metric-label">Wind speed</p>
                <p class="metric-value">${current.wind_speed_10m} km/h</p>
                <p class="metric-subtext">Measured at 10 meters</p>
            </article>
        </div>

        <section class="forecast">
            <h2>3-Day Outlook</h2>
            <div class="forecast-grid">
                ${daily.time.slice(0, 3).map((day, index) => `
                    <article class="forecast-item">
                        <p class="forecast-day">${formatDay(day)}</p>
                        <p class="forecast-temp">${Math.round(daily.temperature_2m_max[index])}° / ${Math.round(daily.temperature_2m_min[index])}°C</p>
                        <p>${weatherDescription(daily.weather_code[index])}</p>
                    </article>
                `).join('')}
            </div>
        </section>
    `;
}

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const city = cityInput.value.trim();

    if (!city) {
        setStatus('Enter a city name to search.', true);
        return;
    }

    getWeather(city);
});

getWeather('London');
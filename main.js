const API_GEO = "https://geocoding-api.open-meteo.com/v1/search";
const API_WEATHER = "https://api.open-meteo.com/v1/forecast";

// Получаем элементы HTML
const form = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const status = document.getElementById("status");
const searchButton = form.querySelector("button");

const cityElement = document.getElementById("city");
const temperature = document.getElementById("temperature");
const weatherIcon = document.getElementById("weatherIcon");
const description = document.getElementById("description");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");

// Справочник погоды
const weatherCodes = {
    0: { text: "Ясно", icon: "☀️" },
    1: { text: "Малооблачно", icon: "🌤️" },
    2: { text: "Переменная облачность", icon: "⛅" },
    3: { text: "Пасмурно", icon: "☁️" },
    45: { text: "Туман", icon: "🌫️" },
    48: { text: "Туман", icon: "🌫️" },
    51: { text: "Морось", icon: "🌧️" },
    53: { text: "Морось", icon: "🌧️" },
    55: { text: "Сильная морось", icon: "🌧️" },
    61: { text: "Слабый дождь", icon: "🌧️" },
    63: { text: "Умеренный дождь", icon: "🌧️" },
    65: { text: "Сильный дождь", icon: "🌧️" },
    71: { text: "Слабый снег", icon: "🌨️" },
    73: { text: "Умеренный снег", icon: "❄️" },
    75: { text: "Сильный снег", icon: "❄️" },
    80: { text: "Ливень", icon: "🌧️" },
    81: { text: "Ливень", icon: "🌧️" },
    82: { text: "Сильный ливень", icon: "⛈️" },
    85: { text: "Снегопад", icon: "🌨️" },
    86: { text: "Сильный снегопад", icon: "❄️" },
    95: { text: "Гроза", icon: "⛈️" },
    96: { text: "Гроза с градом", icon: "⛈️" },
    99: { text: "Сильная гроза с градом", icon: "⛈️" }
};

// 1. Получение JSON с проверкой ответа
async function getJSON(url) {
    const res = await fetch(url);

    if (!res.ok) {
        throw new Error(`Ошибка сервера: ${res.status}`);
    }

    return await res.json();
}

// 2. Поиск города
async function findCity(name) {
    const params = new URLSearchParams({
        name: name,
        count: 1,
        language: "ru"
    });

    const url = `${API_GEO}?${params}`;
    const data = await getJSON(url);

    if (!data.results || data.results.length === 0) {
        throw new Error("Город не найден");
    }

    return data.results[0];
}

// 3. Получение погоды
async function getWeather(lat, lon) {
    const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        timezone: "auto",
        forecast_days: 7
    });

    const url = `${API_WEATHER}?${params}`;

    return await getJSON(url);
}

// 4. Вывод текущей погоды
function showWeather(city, data) {
    const current = data.current;

    const weather = weatherCodes[current.weather_code] || {
        text: "Нет данных",
        icon: "❔"
    };

    cityElement.textContent = `${city.name}, ${city.country}`;

    temperature.textContent =
        `${Math.round(current.temperature_2m)}°`;

    weatherIcon.textContent = weather.icon;
    description.textContent = weather.text;

    humidity.textContent =
        `${current.relative_humidity_2m}%`;

    wind.textContent =
        `${Math.round(current.wind_speed_10m)} км/ч`;

    status.textContent = "Погода успешно загружена";
}

// Вывод прогноза на 7 дней
function showForecast(data) {
    const forecastList = document.getElementById("forecastList");

    const daily = data.daily;

    // Находим индекс самого тёплого дня
    const warmestIndex = daily.temperature_2m_max.indexOf(
        Math.max(...daily.temperature_2m_max)
    );

    forecastList.innerHTML = "";

    // Создаём 7 карточек
    for (let i = 0; i < 7; i++) {
        const date = daily.time[i];

        const dayName = i === 0
            ? "Сегодня"
            : new Date(date).toLocaleDateString("ru-RU", {
                weekday: "short"
            });

        const weather = weatherCodes[daily.weather_code[i]] || {
            text: "Нет данных",
            icon: "❔"
        };

        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);

        const card = document.createElement("div");
        card.className = "day";

        // Подсвечиваем самый тёплый день
        if (i === warmestIndex) {
            card.classList.add("warmest");
        }

        card.innerHTML = `
            <p>${dayName}</p>
            <span>${weather.icon}</span>
            <b>${maxTemp}°</b>
            <small>${minTemp}°</small>
        `;

        forecastList.append(card);
    }
}


form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = cityInput.value.trim();

    if (!name) {
        status.textContent = "Введите название города";
        return;
    }

    // Начало загрузки
    searchButton.disabled = true;
    status.textContent = "Загрузка...";

    try {
        const city = await findCity(name);

        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        showWeather(city, weather);
        showForecast(weather);

        // Сохраняем последний найденный город
        localStorage.setItem("city", city.name);

    } catch (err) {
        console.error(err);

        if (err.message === "Город не найден") {
            status.textContent = "Город не найден";
        } else if (err.message.startsWith("Ошибка сервера")) {
            status.textContent = "Сервис погоды недоступен";
        } else {
            status.textContent = "Нет соединения с Интернетом";
        }

    } finally {
        // Завершение загрузки
        searchButton.disabled = false;
    }
});

// Загружаем последний город или Алматы
const savedCity = localStorage.getItem("city") || "Алматы";

cityInput.value = savedCity;

// Автоматически загружаем погоду
form.requestSubmit();
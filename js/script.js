// --- LÓGICA DEL INTRO SPLASH ---
const introSplash = document.getElementById('intro-splash');
const introVideo = document.getElementById('intro-video');

const videos = ["assets/video/nuevo-video-inicio.mp4"];

let currentVideoIndex = 0;

if (introSplash && introVideo) {
    // Bucle automático si solo hay un video
    introVideo.loop = true;
    
    // Al hacer clic, ocultar la pantalla de intro y permitir scroll
    introSplash.addEventListener('click', () => {
        introSplash.classList.add('hidden');
        introVideo.pause();

        // Habilitar el scroll en la página principal
        document.body.classList.remove('no-scroll');

        // Desplazarse al inicio por si acaso
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // --- OMITIR INTRO SI VIENE DE OTRA PÁGINA O MOSTRARLA AL REFRESCAR ---
    const urlParams = new URLSearchParams(window.location.search);
    const navEntries = performance.getEntriesByType("navigation");
    const isReload = navEntries.length > 0 && navEntries[0].type === "reload";

    if (!isReload && urlParams.get('skipIntro') === 'true') {
        introSplash.style.display = 'none';
        introSplash.classList.add('hidden');
        introVideo.pause();
        document.body.classList.remove('no-scroll');
    } else if (isReload) {
        // Limpiamos la URL para que quede bonita si refrescó sobre un skipIntro
        history.replaceState(null, '', window.location.pathname);
    }
}

// --- CONFIGURACIÓN DEL CALENDARIO INTERACTIVO 2026 ---
// Nota: El array MONTH_INFO ahora se encuentra en index.html para facilitar su edición.


const HOLIDAYS = {
    "1-1": "Año Nuevo",
    "1-12": "Reyes Magos",
    "3-23": "San José",
    "4-2": "Jueves Santo",
    "4-3": "Viernes Santo",
    "5-1": "Día del Trabajo",
    "5-18": "Ascensión",
    "6-8": "Corpus Christi",
    "6-15": "Sagrado Corazón",
    "12-8": "Inmaculada",
    "12-25": "Navidad"
};

class Calendar {
    constructor() {
        this.date = new Date(2026, 0, 1);
        this.selectedDate = new Date();
        this.events = JSON.parse(localStorage.getItem('calendarEvents')) || {};

        this.initDOM();
        this.addEventListeners();
        this.render();
    }

    initDOM() {
        this.display = document.getElementById('currentDateDisplay');
        this.grid = document.getElementById('calendarGrid');
        this.monthImg = document.getElementById('monthImage');
        this.imageTitle = document.getElementById('imageTitle');
        this.imageDesc = document.getElementById('imageDesc');
        this.eventsList = document.getElementById('eventsList');
        this.selectedDateText = document.getElementById('selectedDateText');
        this.noEventsMsg = document.getElementById('noEventsMsg');

        this.modal = document.getElementById('modalOverlay');
        this.eventInput = document.getElementById('eventInput');
        this.modalDateDisplay = document.getElementById('modalDateDisplay');
    }

    addEventListeners() {
        document.getElementById('prevMonth').onclick = () => this.changeMonth(-1);
        document.getElementById('nextMonth').onclick = () => this.changeMonth(1);
        document.getElementById('todayBtn').onclick = () => {
            this.date = new Date();
            this.selectedDate = new Date();
            this.render();
        };

        document.getElementById('cancelBtn').onclick = () => this.closeModal();
        document.getElementById('saveBtn').onclick = () => this.saveEvent();

        window.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });
    }

    changeMonth(delta) {
        this.date.setMonth(this.date.getMonth() + delta);
        this.render();
    }

    render() {
        const year = this.date.getFullYear();
        const month = this.date.getMonth();

        const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(this.date);
        this.display.innerText = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`;

        // Obtener configuración desde el HTML (etiquetas <img> ocultas)
        const configImages = document.querySelectorAll('.cal-config-image');
        const imgEl = configImages[month % 12];

        if (imgEl) {
            this.monthImg.src = imgEl.getAttribute('src');
            this.imageTitle.innerText = imgEl.getAttribute('title');
            this.imageDesc.innerText = imgEl.getAttribute('alt');
        }

        this.renderGrid(year, month);
        this.updateEventsPanel();
    }

    renderGrid(year, month) {
        this.grid.innerHTML = '';
        const dayNames = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
        dayNames.forEach(name => {
            const div = document.createElement('div');
            div.className = 'day-name';
            div.innerText = name;
            this.grid.appendChild(div);
        });

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const prevMonthDays = new Date(year, month, 0).getDate();

        for (let i = firstDay; i > 0; i--) {
            this.createDayElement(new Date(year, month - 1, prevMonthDays - i + 1), true);
        }
        for (let i = 1; i <= daysInMonth; i++) {
            this.createDayElement(new Date(year, month, i), false);
        }
        const totalCells = 42;
        const currentCells = firstDay + daysInMonth;
        for (let i = 1; i <= (totalCells - currentCells); i++) {
            this.createDayElement(new Date(year, month + 1, i), true);
        }
    }

    createDayElement(date, isOtherMonth) {
        const div = document.createElement('div');
        div.className = 'day';
        if (isOtherMonth) div.classList.add('other-month');

        const d = date.getDate();
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        const dateKey = `${y}-${m}-${d}`;
        const holidayKey = `${m}-${d}`;

        const today = new Date();
        if (d === today.getDate() && date.getMonth() === today.getMonth() && y === today.getFullYear()) {
            div.classList.add('today');
        }

        if (this.events[dateKey] && this.events[dateKey].length > 0) {
            div.classList.add('has-event');
        }

        if (HOLIDAYS[holidayKey]) {
            div.classList.add('holiday');
            div.title = HOLIDAYS[holidayKey];
        }

        div.onclick = () => {
            if (isOtherMonth) {
                this.date = new Date(date);
                this.selectedDate = new Date(date);
                this.render();
            } else {
                this.selectedDate = new Date(date);
                this.updateEventsPanel();
                this.openModal();
            }
        };

        div.innerText = d;
        this.grid.appendChild(div);
    }

    updateEventsPanel() {
        const d = this.selectedDate;
        const dateKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
        const holidayKey = `${d.getMonth() + 1}-${d.getDate()}`;
        this.selectedDateText.innerText = `${d.getDate()} / ${d.getMonth() + 1}`;
        this.eventsList.innerHTML = '';

        const dayEvents = this.events[dateKey] || [];
        if (HOLIDAYS[holidayKey]) {
            const li = document.createElement('li');
            li.className = 'event-item';
            li.style.borderLeft = "3px solid #ef4444";
            li.innerHTML = `<span>🎉 ${HOLIDAYS[holidayKey]}</span>`;
            this.eventsList.appendChild(li);
        }

        if (dayEvents.length === 0 && !HOLIDAYS[holidayKey]) {
            this.noEventsMsg.style.display = 'block';
        } else {
            this.noEventsMsg.style.display = 'none';
            dayEvents.forEach((event, index) => {
                const li = document.createElement('li');
                li.className = 'event-item';
                li.innerHTML = `<span>${event}</span><button class="delete-event" data-key="${dateKey}" data-index="${index}">&times;</button>`;
                this.eventsList.appendChild(li);
            });

            // Delegación de eventos para borrar
            this.eventsList.querySelectorAll('.delete-event').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    this.deleteEvent(btn.dataset.key, btn.dataset.index);
                };
            });
        }
    }

    openModal() {
        const d = this.selectedDate;
        this.modalDateDisplay.innerText = `${d.getDate()} de ${new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(d)} de ${d.getFullYear()}`;
        this.modal.style.display = 'flex';
        this.eventInput.focus();
    }

    closeModal() {
        this.modal.style.display = 'none';
        this.eventInput.value = '';
    }

    saveEvent() {
        const text = this.eventInput.value.trim();
        if (!text) return;
        const d = this.selectedDate;
        const dateKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
        if (!this.events[dateKey]) this.events[dateKey] = [];
        this.events[dateKey].push(text);
        localStorage.setItem('calendarEvents', JSON.stringify(this.events));
        this.render();
        this.closeModal();
    }

    deleteEvent(dateKey, index) {
        this.events[dateKey].splice(index, 1);
        if (this.events[dateKey].length === 0) delete this.events[dateKey];
        localStorage.setItem('calendarEvents', JSON.stringify(this.events));
        this.render();
    }
}

const calendarGrid = document.getElementById('calendarGrid');
if (calendarGrid) {
    new Calendar();
}

// --- LÓGICA DE LA PLAYLIST ---
const playerContainer = document.getElementById('playerContainer');
if (playerContainer) {
    const mainAudio = document.getElementById('main-audio');
    const playBtn = document.getElementById('playBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const songList = document.getElementById('songList');
    const currentTitle = document.getElementById('currentSongTitle');
    const currentArtist = document.getElementById('currentSongArtist');
    const progressBar = document.getElementById('progressBar');
    const progressContainer = document.getElementById('progressContainer');
    const currentTimeEl = document.getElementById('currentTime');
    const durationEl = document.getElementById('duration');

    const songs = Array.from(document.querySelectorAll('.song-item'));
    let songIndex = 0;

    function loadSong(index, shouldLoad = true) {
        const song = songs[index];
        const src = song.getAttribute('data-src');
        
        // Extraer artista y título
        const fullText = song.querySelector('span:first-child').innerText;
        const parts = fullText.split(' - ');

        currentTitle.innerText = parts[0];
        currentArtist.innerText = parts[1] || 'Artista Desconocido';
        
        // Solo cargar el archivo si es necesario (evita descargas automáticas iniciales)
        if (shouldLoad) {
            mainAudio.src = src;
        }

        songs.forEach(s => s.classList.remove('active'));
        song.classList.add('active');
    }

    function playSong() {
        // Cargar el src si aún está vacío (para la primera vez)
        if (!mainAudio.src || mainAudio.src.endsWith(window.location.pathname) || mainAudio.src === "") {
            const src = songs[songIndex].getAttribute('data-src');
            mainAudio.src = src;
        }
        playerContainer.classList.add('playing');
        playBtn.innerText = 'Pausar';
        mainAudio.play();
    }

    function pauseSong() {
        playerContainer.classList.remove('playing');
        playBtn.innerText = 'Reproducir';
        mainAudio.pause();
    }

    function nextSong() {
        songIndex = (songIndex + 1) % songs.length;
        loadSong(songIndex);
        playSong();
    }

    function prevSong() {
        songIndex = (songIndex - 1 + songs.length) % songs.length;
        loadSong(songIndex);
        playSong();
    }

    function updateProgress(e) {
        const { duration, currentTime } = e.srcElement;
        if (isNaN(duration)) return;

        const progressPercent = (currentTime / duration) * 100;
        progressBar.style.width = `${progressPercent}%`;

        // Update time displays
        currentTimeEl.innerText = formatTime(currentTime);
        durationEl.innerText = formatTime(duration);
    }

    function setProgress(e) {
        const width = this.clientWidth;
        const clickX = e.offsetX;
        const duration = mainAudio.duration;
        mainAudio.currentTime = (clickX / width) * duration;
    }

    function formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return `${min}:${sec < 10 ? '0' : ''}${sec}`;
    }

    // Event Listeners
    playBtn.addEventListener('click', () => {
        const isPlaying = playerContainer.classList.contains('playing');
        if (isPlaying) {
            pauseSong();
        } else {
            playSong();
        }
    });

    prevBtn.addEventListener('click', prevSong);
    nextBtn.addEventListener('click', nextSong);

    // Delegación de eventos para la lista de canciones
    songList.addEventListener('click', (e) => {
        const item = e.target.closest('.song-item');
        if (item) {
            songIndex = songs.indexOf(item);
            loadSong(songIndex);
            playSong();
        }
    });

    mainAudio.addEventListener('timeupdate', updateProgress);
    mainAudio.addEventListener('ended', nextSong);
    progressContainer.addEventListener('click', setProgress);

    // Iniciar con la primera canción en pantalla, pero sin descargar el archivo aún
    loadSong(songIndex, false);
}

// --- LÓGICA DEL CURSOR PERSONALIZADO OPTIMIZADA ---
const cursor = document.getElementById('custom-cursor');
const follower = document.getElementById('cursor-follower');

// No ejecutar nada del cursor en dispositivos táctiles para ahorrar recursos
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;

if (!isTouchDevice && cursor && follower) {
    let mouseX = 0, mouseY = 0;
    let followerX = 0, followerY = 0;
    let rafActive = false;

    // Solo se dispara con el movimiento del mouse
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        
        // Actualizamos el cursor principal instantáneamente
        cursor.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
        
        // Si el bucle de animación no está corriendo, inícialo
        if (!rafActive) {
            rafActive = true;
            requestAnimationFrame(animateCursor);
        }
    });

    function animateCursor() {
        const dx = mouseX - followerX;
        const dy = mouseY - followerY;

        // Si la distancia es insignificante, detenemos el bucle para ahorrar batería/CPU
        if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
            rafActive = false;
            return; 
        }

        followerX += dx * 0.15;
        followerY += dy * 0.15;

        follower.style.transform = `translate3d(${followerX}px, ${followerY}px, 0) translate(-50%, -50%)`;

        requestAnimationFrame(animateCursor);
    }
} else if (isTouchDevice) {
    // Si es móvil, nos aseguramos que el cursor esté oculto (limpieza extra)
    if (cursor) cursor.style.display = 'none';
    if (follower) follower.style.display = 'none';
}

// Delegación de eventos para el efecto hover del cursor (Optimizada)
let lastHoverTarget = null;
document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('a, button, .song-item, .calendar-day, .back-to-home, .gallery-item, #intro-splash, #enter-btn');
    if (target !== lastHoverTarget) {
        lastHoverTarget = target;
        if (target) {
            document.body.classList.add('cursor-hover');
            if (target.classList.contains('magazine-link')) {
                document.body.classList.add('cursor-magazine');
            } else {
                document.body.classList.remove('cursor-magazine');
            }
        } else {
            document.body.classList.remove('cursor-hover');
            document.body.classList.remove('cursor-magazine');
        }
    }
});

// --- LÓGICA DE REVELADO AL HACER SCROLL (Intersection Observer) ---
const observerOptions = {
    threshold: 0.15 // Se activa cuando el 15% del elemento es visible
};

const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            revealObserver.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.reveal').forEach(el => {
    revealObserver.observe(el);
});

// --- LÓGICA DEL CARRUSEL DE EXPERIENCIAS ---
const contentGrid = document.getElementById('contenido');
const prevSlideBtn = document.getElementById('prevSlide');
const nextSlideBtn = document.getElementById('nextSlide');

if (contentGrid && prevSlideBtn && nextSlideBtn) {
    nextSlideBtn.addEventListener('click', () => {
        // Verificar si está al final del carrusel (con un pequeño margen de error por redondeo)
        if (Math.ceil(contentGrid.scrollLeft + contentGrid.clientWidth) >= contentGrid.scrollWidth) {
            // Volver a la primera imagen
            contentGrid.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
            contentGrid.scrollBy({ left: contentGrid.clientWidth, behavior: 'smooth' });
        }
    });

    prevSlideBtn.addEventListener('click', () => {
        // Verificar si está en la primera imagen
        if (contentGrid.scrollLeft <= 0) {
            // Ir a la última imagen
            contentGrid.scrollTo({ left: contentGrid.scrollWidth, behavior: 'smooth' });
        } else {
            contentGrid.scrollBy({ left: -contentGrid.clientWidth, behavior: 'smooth' });
        }
    });
}

// --- LÓGICA DEL VISUALIZADOR DE FOTOS (LIGHTBOX) ---
const lightbox = document.getElementById('gallery-lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const closeLightbox = document.getElementById('close-lightbox');
const prevLightboxBtn = document.getElementById('prev-lightbox');
const nextLightboxBtn = document.getElementById('next-lightbox');

if (lightbox && lightboxImg && closeLightbox) {
    let currentImageIndex = 0;
    let galleryImages = [];

    const populateGallery = () => {
        galleryImages = Array.from(document.querySelectorAll('.gallery-item img')).map(img => img.src);
    };

    const preloadImage = (index) => {
        if (index < 0) index = galleryImages.length - 1;
        if (index >= galleryImages.length) index = 0;
        const img = new Image();
        img.src = galleryImages[index];
    };

    const showImage = (index) => {
        if (galleryImages.length === 0) populateGallery();
        
        if (index < 0) index = galleryImages.length - 1;
        if (index >= galleryImages.length) index = 0;
        
        currentImageIndex = index;
        
        // Efecto de transición suave al cambiar de imagen
        lightboxImg.style.opacity = '0';
        setTimeout(() => {
            lightboxImg.src = galleryImages[currentImageIndex];
            lightboxImg.onload = () => {
                lightboxImg.style.opacity = '1';
            };
            
            // Precarga inteligente: Cargar la siguiente y anterior en segundo plano
            preloadImage(currentImageIndex + 1);
            preloadImage(currentImageIndex - 1);
        }, 150);
    };

    document.addEventListener('click', (e) => {
        const item = e.target.closest('.gallery-item');
        if (item) {
            if (galleryImages.length === 0) populateGallery();
            const img = item.querySelector('img');
            if (img && img.src) {
                currentImageIndex = galleryImages.indexOf(img.src);
                showImage(currentImageIndex);
                lightbox.classList.add('active');
                document.body.classList.add('no-scroll');
            }
        }
    });

    const hideLightbox = () => {
        lightbox.classList.remove('active');
        document.body.classList.remove('no-scroll');
        setTimeout(() => {
            if (!lightbox.classList.contains('active')) {
                lightboxImg.src = '';
            }
        }, 400);
    };

    if (closeLightbox) closeLightbox.addEventListener('click', hideLightbox);

    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox || e.target.classList.contains('lightbox-content')) {
            hideLightbox();
        }
    });

    if (prevLightboxBtn) {
        prevLightboxBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            showImage(currentImageIndex - 1);
        });
    }

    if (nextLightboxBtn) {
        nextLightboxBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            showImage(currentImageIndex + 1);
        });
    }

    document.addEventListener('keydown', (e) => {
        if (lightbox.classList.contains('active')) {
            if (e.key === 'Escape') hideLightbox();
            if (e.key === 'ArrowLeft') showImage(currentImageIndex - 1);
            if (e.key === 'ArrowRight') showImage(currentImageIndex + 1);
        }
    });

    // Soporte para gestos Swipe en moviles
    let touchStartX = 0;
    let touchEndX = 0;

    lightbox.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
    }, {passive: true});

    lightbox.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, {passive: true});

    function handleSwipe() {
        const swipeThreshold = 50;
        const deltaX = touchEndX - touchStartX;
        
        if (Math.abs(deltaX) > swipeThreshold) {
            if (deltaX < 0) {
                showImage(currentImageIndex + 1); // Deslizar Izquierda -> Siguiente
            } else {
                showImage(currentImageIndex - 1); // Deslizar Derecha -> Anterior
            }
        }
    }
}



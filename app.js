// Military Child Care Search - Main Application

let map;
let markers = [];
let activeMarkerId = null;
let currentProviders = [...PROVIDERS];
let activeFilters = {};

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    renderResults(currentProviders);
    setupEventListeners();
    updateResultsInfo(currentProviders.length);
});

// ──────────────────────────────────────
// MAP INITIALIZATION
// ──────────────────────────────────────

function initMap() {
    map = L.map('map', {
        center: [39.8283, -98.5795], // Center of US
        zoom: 4,
        zoomControl: false
    });

    // Add zoom control to bottom-right (Google Maps style)
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Satellite + labels tile layer (similar to Google Maps satellite view from screenshot)
    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Imagery &copy; Esri',
        maxZoom: 19
    });

    const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
    });

    const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19
    });

    // Default to satellite view like in the screenshot
    satellite.addTo(map);
    labels.addTo(map);

    // Layer control
    const baseLayers = {
        "Satellite": satellite,
        "Map": streets
    };

    L.control.layers(baseLayers, {}, { position: 'bottomleft' }).addTo(map);

    // Add markers for all providers
    addMarkers(currentProviders);

    // Show search area button on map move
    map.on('moveend', () => {
        document.getElementById('searchAreaBtn').style.display = 'block';
    });
}

function addMarkers(providers) {
    // Clear existing markers
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    providers.forEach(provider => {
        const color = BRANCH_COLORS[provider.branch] || '#d93025';

        const icon = L.divIcon({
            className: 'marker-wrapper',
            html: `<div class="custom-marker" style="background:${color}" data-id="${provider.id}">
                     <i class="fas fa-child"></i>
                   </div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -32]
        });

        const marker = L.marker([provider.lat, provider.lng], { icon })
            .addTo(map);

        // Popup content
        const popupHtml = `
            <div class="popup-content">
                <div class="popup-name">${provider.name}</div>
                <div class="popup-rating">
                    <span style="color:#e8710a;font-weight:500">${provider.rating}</span>
                    <span style="color:#e8710a">${renderStarsHTML(provider.rating)}</span>
                    <span style="color:#70757a">(${provider.reviewCount})</span>
                </div>
                <div class="popup-type">${provider.type} · ${provider.branch}</div>
                <div class="popup-address">${provider.address}</div>
            </div>
        `;

        marker.bindPopup(popupHtml, { maxWidth: 300 });

        marker.on('click', () => {
            highlightResult(provider.id);
            scrollToResult(provider.id);
        });

        marker.providerId = provider.id;
        markers.push(marker);
    });
}

function highlightMarker(providerId) {
    markers.forEach(m => {
        const el = m.getElement();
        if (!el) return;
        const div = el.querySelector('.custom-marker');
        if (!div) return;
        if (m.providerId === providerId) {
            div.classList.add('active');
        } else {
            div.classList.remove('active');
        }
    });
}

// ──────────────────────────────────────
// RESULTS LIST
// ──────────────────────────────────────

function renderResults(providers) {
    const list = document.getElementById('resultsList');
    list.innerHTML = '';

    if (providers.length === 0) {
        list.innerHTML = `
            <div style="padding:40px 20px;text-align:center;color:#70757a;">
                <i class="fas fa-search" style="font-size:48px;margin-bottom:16px;display:block;color:#dadce0"></i>
                <p style="font-size:16px;margin-bottom:8px;">No results found</p>
                <p style="font-size:14px;">Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }

    providers.forEach(provider => {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.dataset.id = provider.id;

        const statusClass = provider.status === 'open' ? 'status-open' :
                           provider.status === 'closed' ? 'status-closed' : 'status-opens-soon';
        const statusText = provider.status === 'open' ? 'Open' :
                          provider.status === 'closed' ? 'Closed' :
                          'Opens soon';

        card.innerHTML = `
            <div class="result-info">
                <div class="result-name">${provider.name}</div>
                <div class="result-rating">
                    <span class="rating-number">${provider.rating}</span>
                    <span class="stars">${renderStarsHTML(provider.rating)}</span>
                    <span class="review-count">(${provider.reviewCount})</span>
                    <span style="color:#70757a;margin-left:4px;">· ${provider.priceRange}</span>
                </div>
                <div class="result-meta">${provider.type} · ${provider.branch}</div>
                <div class="result-address">${provider.address}</div>
                <div class="result-status">
                    <span class="${statusClass}">${statusText}</span>
                    <span style="color:#70757a;"> · ${provider.hours.Mon}</span>
                </div>
                <div class="result-quote">"${provider.topReview}"</div>
                <div class="result-actions">
                    <button class="action-btn" onclick="event.stopPropagation(); openProviderWebsite('${provider.website}')">
                        <i class="fas fa-external-link-alt"></i> Website
                    </button>
                    <button class="action-btn" onclick="event.stopPropagation(); openDirections(${provider.lat}, ${provider.lng})">
                        <i class="fas fa-directions"></i> Directions
                    </button>
                </div>
            </div>
            <img class="result-image" src="${provider.image}" alt="${provider.name}" loading="lazy"
                 onerror="this.style.background='#e8f0fe';this.style.display='flex';this.alt='${provider.branch}'">
        `;

        card.addEventListener('click', () => {
            showProviderDetail(provider.id);
        });

        card.addEventListener('mouseenter', () => {
            highlightMarker(provider.id);
            const marker = markers.find(m => m.providerId === provider.id);
            if (marker) marker.openPopup();
        });

        card.addEventListener('mouseleave', () => {
            highlightMarker(null);
        });

        list.appendChild(card);
    });
}

function highlightResult(providerId) {
    document.querySelectorAll('.result-card').forEach(card => {
        card.classList.toggle('active', parseInt(card.dataset.id) === providerId);
    });
}

function scrollToResult(providerId) {
    const card = document.querySelector(`.result-card[data-id="${providerId}"]`);
    if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function updateResultsInfo(count) {
    document.getElementById('resultsInfo').innerHTML =
        `<i class="fas fa-info-circle" style="margin-right:4px;"></i> ${count} provider${count !== 1 ? 's' : ''}`;
}

// ──────────────────────────────────────
// PROVIDER DETAIL PANEL
// ──────────────────────────────────────

function showProviderDetail(providerId) {
    const provider = PROVIDERS.find(p => p.id === providerId);
    if (!provider) return;

    const panel = document.getElementById('detailPanel');
    const content = document.getElementById('detailContent');
    const sidebar = document.getElementById('sidebar');

    // Fly to provider on map
    map.flyTo([provider.lat, provider.lng], 14, { duration: 1 });
    highlightMarker(providerId);

    const statusClass = provider.status === 'open' ? 'status-open' :
                       provider.status === 'closed' ? 'status-closed' : 'status-opens-soon';
    const statusText = provider.status === 'open' ? 'Open' :
                      provider.status === 'closed' ? 'Closed' :
                      'Opens soon';

    // Build hours table
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const today = days[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
    let hoursHTML = '<table class="hours-table">';
    days.forEach(day => {
        const isToday = day === today;
        hoursHTML += `<tr${isToday ? ' class="today"' : ''}>
            <td>${day}${isToday ? ' (today)' : ''}</td>
            <td>${provider.hours[day]}</td>
        </tr>`;
    });
    hoursHTML += '</table>';

    // Build reviews
    let reviewsHTML = '';
    provider.reviews.forEach(review => {
        reviewsHTML += `
            <div class="review-card">
                <div class="review-author">
                    <div class="review-avatar">${review.avatar}</div>
                    <div>
                        <div class="review-author-name">${review.author}</div>
                        <div class="review-date">${review.date}</div>
                    </div>
                </div>
                <div class="review-stars">${renderStarsHTML(review.rating)}</div>
                <div class="review-text">${review.text}</div>
            </div>
        `;
    });

    // Services tags
    let servicesHTML = provider.services.map(s =>
        `<span style="display:inline-block;padding:4px 12px;background:#e8f0fe;border-radius:16px;font-size:13px;color:#1a73e8;margin:2px;">${s}</span>`
    ).join('');

    // Age groups tags
    let ageHTML = provider.ageGroups.map(a =>
        `<span style="display:inline-block;padding:4px 12px;background:#fef7e0;border-radius:16px;font-size:13px;color:#e8710a;margin:2px;">${a}</span>`
    ).join('');

    content.innerHTML = `
        <button class="detail-back" onclick="hideProviderDetail()">
            <i class="fas fa-arrow-left"></i>
        </button>
        <img class="detail-header-img" src="${provider.image}" alt="${provider.name}"
             onerror="this.style.background='linear-gradient(135deg,#1a73e8,#0d47a1)';this.style.height='120px';">

        <div class="detail-body">
            <div class="detail-name">${provider.name}</div>
            <div class="detail-rating-row">
                <span class="detail-rating-num">${provider.rating}</span>
                <span class="detail-stars">${renderStarsHTML(provider.rating)}</span>
                <span class="detail-review-count">(${provider.reviewCount})</span>
            </div>
            <div class="detail-type">${provider.type} · <span style="color:${BRANCH_COLORS[provider.branch]};font-weight:500;">${provider.branch}</span> · ${provider.priceRange}</div>

            <!-- Tabs -->
            <div class="detail-tabs">
                <button class="detail-tab active" data-tab="overview">Overview</button>
                <button class="detail-tab" data-tab="reviews">Reviews</button>
                <button class="detail-tab" data-tab="about">About</button>
            </div>

            <!-- Action Buttons Row -->
            <div class="detail-actions">
                <button class="detail-action" onclick="openDirections(${provider.lat}, ${provider.lng})">
                    <div class="icon-circle"><i class="fas fa-directions"></i></div>
                    <span>Directions</span>
                </button>
                <button class="detail-action" onclick="saveProvider(${provider.id})">
                    <div class="icon-circle"><i class="fas fa-bookmark"></i></div>
                    <span>Save</span>
                </button>
                <button class="detail-action" onclick="openProviderWebsite('${provider.website}')">
                    <div class="icon-circle"><i class="fas fa-globe"></i></div>
                    <span>Website</span>
                </button>
                <button class="detail-action" onclick="shareProvider(${provider.id})">
                    <div class="icon-circle"><i class="fas fa-share"></i></div>
                    <span>Share</span>
                </button>
            </div>

            <!-- Quick Actions -->
            <div class="detail-quick-actions">
                <button class="quick-action-btn" onclick="openMCCRequest('${encodeURIComponent(provider.name)}')">
                    <i class="fas fa-clipboard-list"></i> Request Care
                </button>
                <button class="quick-action-btn" onclick="openProviderWebsite('${provider.website}')">
                    <i class="fas fa-external-link-alt"></i> Provider Site
                </button>
            </div>

            <!-- Tab Content: Overview -->
            <div class="tab-content" id="tab-overview">
                <!-- Service Options -->
                <div class="service-options">
                    <span class="service-option"><i class="fas fa-check-circle"></i> ${provider.accreditation}</span>
                </div>
                <div class="service-options">
                    <span class="service-option"><i class="fas fa-check-circle"></i> ${provider.waitlistStatus}</span>
                </div>

                <!-- Info Rows -->
                <div class="detail-info-section">
                    <div class="info-row">
                        <i class="fas fa-map-marker-alt"></i>
                        <div class="info-row-content">
                            <p>${provider.address}</p>
                        </div>
                    </div>
                    <div class="info-row">
                        <i class="fas fa-clock"></i>
                        <div class="info-row-content">
                            <p><span class="${statusClass}">${statusText}</span> · Closes ${getCloseTime(provider)}</p>
                            <div style="margin-top:8px;">${hoursHTML}</div>
                        </div>
                    </div>
                    <div class="info-row">
                        <i class="fas fa-phone"></i>
                        <div class="info-row-content">
                            <a href="tel:${provider.phone}">${provider.phone}</a>
                        </div>
                    </div>
                    <div class="info-row">
                        <i class="fas fa-globe"></i>
                        <div class="info-row-content">
                            <a href="${provider.website}" target="_blank" rel="noopener">${truncateURL(provider.website)}</a>
                        </div>
                    </div>
                    <div class="info-row">
                        <i class="fas fa-dollar-sign"></i>
                        <div class="info-row-content">
                            <p>${provider.priceRange} · ${provider.priceNote}</p>
                        </div>
                    </div>
                </div>

                <!-- Services -->
                <div style="margin-top:16px;">
                    <h4 style="font-size:14px;font-weight:500;margin-bottom:8px;">Services</h4>
                    <div>${servicesHTML}</div>
                </div>

                <!-- Age Groups -->
                <div style="margin-top:16px;">
                    <h4 style="font-size:14px;font-weight:500;margin-bottom:8px;">Age Groups</h4>
                    <div>${ageHTML}</div>
                </div>
            </div>

            <!-- Tab Content: Reviews -->
            <div class="tab-content" id="tab-reviews" style="display:none;">
                <div class="reviews-section">
                    <div class="reviews-header">
                        <h3>${provider.reviewCount} reviews</h3>
                        <button class="sort-btn"><i class="fas fa-sort"></i> Sort</button>
                    </div>

                    <!-- Rating Summary -->
                    <div style="display:flex;align-items:center;gap:16px;margin-bottom:16px;padding:12px;background:#f8f9fa;border-radius:12px;">
                        <div style="text-align:center;">
                            <div style="font-size:36px;font-weight:300;color:#202124;">${provider.rating}</div>
                            <div style="color:#e8710a;font-size:14px;">${renderStarsHTML(provider.rating)}</div>
                        </div>
                        <div style="flex:1;">
                            ${renderRatingBars(provider.reviews)}
                        </div>
                    </div>

                    ${reviewsHTML}
                </div>
            </div>

            <!-- Tab Content: About -->
            <div class="tab-content" id="tab-about" style="display:none;">
                <div style="padding:8px 0;">
                    <h4 style="font-size:14px;font-weight:500;margin-bottom:12px;">About this provider</h4>
                    <p style="font-size:14px;line-height:1.6;color:#3c4043;margin-bottom:16px;">
                        ${provider.name} is a ${provider.type.toLowerCase()} operated by the ${provider.branch}.
                        This facility is ${provider.accreditation.toLowerCase()} and serves children in the following age groups:
                        ${provider.ageGroups.join(', ')}.
                    </p>
                    <h4 style="font-size:14px;font-weight:500;margin-bottom:12px;">How to enroll</h4>
                    <p style="font-size:14px;line-height:1.6;color:#3c4043;margin-bottom:16px;">
                        To request care at this facility, visit
                        <a href="https://public.militarychildcare.csd.disa.mil" target="_blank" rel="noopener" style="color:#1a73e8;">MilitaryChildCare.com</a>
                        and create an account. You can request care at up to 12 facilities. Priority is given based on
                        the DoD priority system.
                    </p>
                    <h4 style="font-size:14px;font-weight:500;margin-bottom:12px;">Fee information</h4>
                    <p style="font-size:14px;line-height:1.6;color:#3c4043;">
                        ${provider.priceNote}. Military-operated CDC fees are standardized based on Total Family Income (TFI)
                        and are significantly below local market rates. Family Child Care homes may set their own rates
                        within DoD guidelines.
                    </p>
                </div>
            </div>
        </div>
    `;

    // Tab switching
    content.querySelectorAll('.detail-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            content.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            content.querySelectorAll('.tab-content').forEach(tc => tc.style.display = 'none');
            document.getElementById(`tab-${tab.dataset.tab}`).style.display = 'block';
        });
    });

    sidebar.style.display = 'none';
    panel.classList.add('open');
}

function hideProviderDetail() {
    const panel = document.getElementById('detailPanel');
    const sidebar = document.getElementById('sidebar');
    panel.classList.remove('open');
    sidebar.style.display = '';
    highlightMarker(null);
    map.flyTo([39.8283, -98.5795], 4, { duration: 1 });
}

// ──────────────────────────────────────
// SEARCH & FILTERS
// ──────────────────────────────────────

function setupEventListeners() {
    // Search
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('searchInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    document.getElementById('clearBtn').addEventListener('click', clearSearch);

    // Sidebar toggle
    document.getElementById('sidebarToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('collapsed');
    });

    // Search area button
    document.getElementById('searchAreaBtn').addEventListener('click', searchThisArea);

    // Filter chips
    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => toggleFilter(chip));
    });
}

function performSearch() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    if (!query) {
        currentProviders = [...PROVIDERS];
    } else {
        currentProviders = PROVIDERS.filter(p =>
            p.name.toLowerCase().includes(query) ||
            p.address.toLowerCase().includes(query) ||
            p.branch.toLowerCase().includes(query) ||
            p.type.toLowerCase().includes(query) ||
            p.services.some(s => s.toLowerCase().includes(query)) ||
            p.ageGroups.some(a => a.toLowerCase().includes(query))
        );
    }

    applyFilters();
    renderResults(currentProviders);
    addMarkers(currentProviders);
    updateResultsInfo(currentProviders.length);

    // Fit map to results
    if (currentProviders.length > 0) {
        const bounds = L.latLngBounds(currentProviders.map(p => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [50, 50] });
    }

    document.getElementById('searchAreaBtn').style.display = 'none';
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    currentProviders = [...PROVIDERS];
    activeFilters = {};
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    document.getElementById('filterPanel').classList.remove('open');
    renderResults(currentProviders);
    addMarkers(currentProviders);
    updateResultsInfo(currentProviders.length);
    map.flyTo([39.8283, -98.5795], 4, { duration: 1 });
}

function searchThisArea() {
    const bounds = map.getBounds();
    currentProviders = PROVIDERS.filter(p =>
        bounds.contains([p.lat, p.lng])
    );
    applyFilters();
    renderResults(currentProviders);
    addMarkers(currentProviders);
    updateResultsInfo(currentProviders.length);
    document.getElementById('searchAreaBtn').style.display = 'none';
}

function toggleFilter(chip) {
    const filterType = chip.dataset.filter;
    const panel = document.getElementById('filterPanel');
    const content = document.getElementById('filterContent');

    // If already active, close
    if (chip.classList.contains('active')) {
        chip.classList.remove('active');
        panel.classList.remove('open');
        delete activeFilters[filterType];
        applyFilters();
        renderResults(currentProviders);
        addMarkers(currentProviders);
        updateResultsInfo(currentProviders.length);
        return;
    }

    // Remove active from other chips
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');

    // Show filter panel
    let filterHTML = '';
    switch (filterType) {
        case 'rating':
            filterHTML = `
                <div class="filter-group">
                    <h4>Minimum Rating</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="rating" data-value="4.5">★ 4.5+</div>
                        <div class="filter-option" data-filter="rating" data-value="4.0">★ 4.0+</div>
                        <div class="filter-option" data-filter="rating" data-value="3.5">★ 3.5+</div>
                        <div class="filter-option" data-filter="rating" data-value="any">Any rating</div>
                    </div>
                </div>
            `;
            break;
        case 'type':
            filterHTML = `
                <div class="filter-group">
                    <h4>Provider Type</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="type" data-value="CDC">Child Development Center</div>
                        <div class="filter-option" data-filter="type" data-value="FCC">Family Child Care Home</div>
                        <div class="filter-option" data-filter="type" data-value="Youth">School Age / Youth Center</div>
                        <div class="filter-option" data-filter="type" data-value="any">All types</div>
                    </div>
                </div>
                <div class="filter-group">
                    <h4>Military Branch</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="branch" data-value="Army">Army</div>
                        <div class="filter-option" data-filter="branch" data-value="Navy">Navy</div>
                        <div class="filter-option" data-filter="branch" data-value="Marine Corps">Marine Corps</div>
                        <div class="filter-option" data-filter="branch" data-value="Air Force">Air Force</div>
                        <div class="filter-option" data-filter="branch" data-value="any">All branches</div>
                    </div>
                </div>
            `;
            break;
        case 'price':
            filterHTML = `
                <div class="filter-group">
                    <h4>Fee Structure</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="price" data-value="$">$ · Income-based (CDCs)</div>
                        <div class="filter-option" data-filter="price" data-value="$$">$$ · Fixed rate (FCC homes)</div>
                        <div class="filter-option" data-filter="price" data-value="any">Any price</div>
                    </div>
                </div>
            `;
            break;
        case 'hours':
            filterHTML = `
                <div class="filter-group">
                    <h4>Availability</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="status" data-value="open">Open now</div>
                        <div class="filter-option" data-filter="status" data-value="any">Any</div>
                    </div>
                </div>
                <div class="filter-group">
                    <h4>Special Hours</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="weekend" data-value="yes">Weekend care available</div>
                        <div class="filter-option" data-filter="extended" data-value="yes">Extended hours</div>
                    </div>
                </div>
            `;
            break;
        case 'all':
            filterHTML = `
                <div class="filter-group">
                    <h4>Accreditation</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="accreditation" data-value="NAEYC">NAEYC Accredited</div>
                        <div class="filter-option" data-filter="accreditation" data-value="DoD">DoD Certified</div>
                        <div class="filter-option" data-filter="accreditation" data-value="any">Any</div>
                    </div>
                </div>
                <div class="filter-group">
                    <h4>Waitlist Status</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="waitlist" data-value="available">Spots available</div>
                        <div class="filter-option" data-filter="waitlist" data-value="any">Any</div>
                    </div>
                </div>
                <div class="filter-group">
                    <h4>Age Group</h4>
                    <div class="filter-options">
                        <div class="filter-option" data-filter="age" data-value="Infant">Infant (6 weeks–12 months)</div>
                        <div class="filter-option" data-filter="age" data-value="Toddler">Toddler (1–3 years)</div>
                        <div class="filter-option" data-filter="age" data-value="Preschool">Preschool (3–5 years)</div>
                        <div class="filter-option" data-filter="age" data-value="School Age">School Age (5–12 years)</div>
                    </div>
                </div>
            `;
            break;
    }

    content.innerHTML = filterHTML;
    panel.classList.add('open');

    // Filter option click handlers
    content.querySelectorAll('.filter-option').forEach(opt => {
        opt.addEventListener('click', () => {
            const key = opt.dataset.filter;
            const val = opt.dataset.value;

            // Toggle selection
            opt.classList.toggle('selected');

            if (val === 'any') {
                delete activeFilters[key];
                content.querySelectorAll(`.filter-option[data-filter="${key}"]`).forEach(o => o.classList.remove('selected'));
            } else {
                activeFilters[key] = val;
                content.querySelector(`.filter-option[data-filter="${key}"][data-value="any"]`)?.classList.remove('selected');
            }

            applyFilters();
            renderResults(currentProviders);
            addMarkers(currentProviders);
            updateResultsInfo(currentProviders.length);
        });
    });
}

function applyFilters() {
    let filtered = [...PROVIDERS];

    // Apply text search first
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    if (query) {
        filtered = filtered.filter(p =>
            p.name.toLowerCase().includes(query) ||
            p.address.toLowerCase().includes(query) ||
            p.branch.toLowerCase().includes(query) ||
            p.type.toLowerCase().includes(query)
        );
    }

    // Apply each active filter
    Object.entries(activeFilters).forEach(([key, value]) => {
        switch (key) {
            case 'rating':
                filtered = filtered.filter(p => p.rating >= parseFloat(value));
                break;
            case 'type':
                filtered = filtered.filter(p => p.type.includes(value));
                break;
            case 'branch':
                filtered = filtered.filter(p => p.branch.includes(value));
                break;
            case 'price':
                filtered = filtered.filter(p => p.priceRange === value);
                break;
            case 'status':
                if (value === 'open') filtered = filtered.filter(p => p.status === 'open');
                break;
            case 'accreditation':
                filtered = filtered.filter(p => p.accreditation.includes(value));
                break;
            case 'waitlist':
                if (value === 'available') filtered = filtered.filter(p => p.waitlistStatus.toLowerCase().includes('available') || p.waitlistStatus.toLowerCase().includes('spots'));
                break;
            case 'age':
                filtered = filtered.filter(p => p.ageGroups.some(a => a.includes(value)));
                break;
            case 'weekend':
                filtered = filtered.filter(p => p.hours.Sat !== 'Closed');
                break;
            case 'extended':
                filtered = filtered.filter(p => p.services.some(s => s.toLowerCase().includes('extended')));
                break;
        }
    });

    currentProviders = filtered;
}

// ──────────────────────────────────────
// HELPER FUNCTIONS
// ──────────────────────────────────────

function renderStarsHTML(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= Math.floor(rating)) {
            stars += '★';
        } else if (i - rating < 1 && i - rating > 0) {
            stars += '★'; // half star shown as full for simplicity
        } else {
            stars += '☆';
        }
    }
    return stars;
}

function renderRatingBars(reviews) {
    const counts = [0, 0, 0, 0, 0]; // 1-5 stars
    reviews.forEach(r => counts[r.rating - 1]++);
    const total = reviews.length;

    let html = '';
    for (let i = 5; i >= 1; i--) {
        const pct = total > 0 ? (counts[i - 1] / total) * 100 : 0;
        html += `
            <div style="display:flex;align-items:center;gap:6px;margin:2px 0;">
                <span style="font-size:12px;width:12px;color:#70757a;">${i}</span>
                <div style="flex:1;height:8px;background:#e0e0e0;border-radius:4px;overflow:hidden;">
                    <div style="width:${pct}%;height:100%;background:#e8710a;border-radius:4px;"></div>
                </div>
            </div>
        `;
    }
    return html;
}

function getCloseTime(provider) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = days[new Date().getDay()];
    const hours = provider.hours[today];
    if (hours === 'Closed') return 'Closed today';
    const parts = hours.split(' – ');
    return parts.length > 1 ? parts[1] : hours;
}

function truncateURL(url) {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '').substring(0, 40) + '...';
}

function openProviderWebsite(url) {
    window.open(url, '_blank', 'noopener');
}

function openDirections(lat, lng) {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank', 'noopener');
}

function openMCCRequest(name) {
    window.open('https://public.militarychildcare.csd.disa.mil/mcc-central/mcchome/search-for-care', '_blank', 'noopener');
}

function saveProvider(id) {
    const saved = JSON.parse(localStorage.getItem('savedProviders') || '[]');
    if (saved.includes(id)) {
        const idx = saved.indexOf(id);
        saved.splice(idx, 1);
        alert('Provider removed from saved list.');
    } else {
        saved.push(id);
        alert('Provider saved! You can access your saved providers anytime.');
    }
    localStorage.setItem('savedProviders', JSON.stringify(saved));
}

function shareProvider(id) {
    const provider = PROVIDERS.find(p => p.id === id);
    if (navigator.share) {
        navigator.share({
            title: provider.name,
            text: `Check out ${provider.name} - Military Child Care`,
            url: window.location.href
        });
    } else {
        navigator.clipboard.writeText(`${provider.name} - ${provider.address}`).then(() => {
            alert('Provider info copied to clipboard!');
        });
    }
}

// Close filter panel when clicking outside
document.addEventListener('click', (e) => {
    const panel = document.getElementById('filterPanel');
    if (panel.classList.contains('open') &&
        !panel.contains(e.target) &&
        !e.target.closest('.chip')) {
        panel.classList.remove('open');
    }
});

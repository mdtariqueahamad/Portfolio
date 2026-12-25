/* ============================================
   PORTFOLIO — script.js
   MD Tarique Ahamad
   Pure vanilla JS — particles, cursor, scroll
   animations, typing, tilt, magnetic buttons,
   counters, loading screen, mobile menu, navbar.
   ============================================ */

(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const clamp = function (value, min, max) {
        return Math.min(Math.max(value, min), max);
    };

    /* ----------------------------------------
       0. LOADING SCREEN & PORTRAIT INIT
       ---------------------------------------- */
    const loadingScreen = document.getElementById('loadingScreen');
    const loaderBarFill = document.getElementById('loaderBarFill');
    let loadProgress = 0;

    let portrait3d = null;

    function initPortraitPoints() {
        const scatterCanvas = document.getElementById('scatterCanvas');
        if (!scatterCanvas || !window.ScatterPortrait3D) return;
        portrait3d = new window.ScatterPortrait3D({
            canvas: scatterCanvas,
            imageSrc: 'photo.png'
        });
    }

    initPortraitPoints();

    function advanceLoader() {
        loadProgress += Math.random() * 25 + 12;
        if (loadProgress > 100) loadProgress = 100;
        loaderBarFill.style.width = loadProgress + '%';
        if (loadProgress < 100) {
            setTimeout(advanceLoader, 160 + Math.random() * 220);
        } else {
            setTimeout(() => {
                loadingScreen.classList.add('fade-out');
                document.body.style.overflow = 'auto';
                triggerHeroAnimations();
            }, 350);
        }
    }

    document.body.style.overflow = 'hidden';
    setTimeout(advanceLoader, 240);

    /* ----------------------------------------
       1. TYPING EFFECT
       ---------------------------------------- */
    const typingElement = document.getElementById('typingText');
    const phrases = [
        'Software Engineer',
        'AI Agents & Tool Calling',
        'Competitive Programmer',
        'Problem Solver · Top 7% LC'
    ];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typingSpeed = 80;

    function typeEffect() {
        const current = phrases[phraseIndex];

        if (isDeleting) {
            typingElement.textContent = current.substring(0, charIndex - 1);
            charIndex--;
            typingSpeed = 40;
        } else {
            typingElement.textContent = current.substring(0, charIndex + 1);
            charIndex++;
            typingSpeed = 80;
        }

        if (!isDeleting && charIndex === current.length) {
            typingSpeed = 2000;
            isDeleting = true;
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length;
            typingSpeed = 400;
        }

        setTimeout(typeEffect, typingSpeed);
    }

    function triggerHeroAnimations() {
        if (prefersReducedMotion) {
            typingElement.textContent = phrases[0];
            return;
        }
        setTimeout(typeEffect, 800);
    }

    /* ----------------------------------------
       5. PINNED HERO -> ABOUT SCATTER STAGE & NAVBAR
       ---------------------------------------- */
    const navbar = document.getElementById('navbar');
    const sections = document.querySelectorAll('.section, .hero');
    const navLinksAll = document.querySelectorAll('.nav-link');
    const heroStage = document.getElementById('heroStage');
    const heroSection = document.getElementById('home');
    const aboutSection = document.getElementById('about');

    // Split hero text & button labels into individual scatterable letters
    const scatterItems = [];

    function deterministicRand(seed) {
        const x = Math.sin(seed * 91.345 + 17.13) * 47453.5453;
        return x - Math.floor(x);
    }

    function splitIntoScatterChars(el, baseIndex) {
        if (!el) return;
        const text = el.textContent;
        el.textContent = '';
        let idx = baseIndex;
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === ' ') {
                const sp = document.createElement('span');
                sp.className = 'scatter-space';
                sp.innerHTML = '&nbsp;';
                el.appendChild(sp);
            } else {
                const span = document.createElement('span');
                span.className = 'scatter-char';
                span.textContent = ch;
                el.appendChild(span);

                const r1 = deterministicRand(idx * 3 + 1);
                const r2 = deterministicRand(idx * 5 + 2);
                const r3 = deterministicRand(idx * 7 + 3);
                scatterItems.push({
                    el: span,
                    dx: (r1 - 0.5) * 260,
                    dy: -(260 + r2 * 420),
                    rot: (r3 - 0.5) * 44,
                    delay: r2 * 0.24
                });
            }
            idx++;
        }
    }

    function initHeroScatterElements() {
        splitIntoScatterChars(document.querySelector('.hero-greeting .scatter-words'), 1);
        document.querySelectorAll('.hero-name .hero-name-line').forEach(function (el, groupIdx) {
            splitIntoScatterChars(el, 30 + groupIdx * 40);
        });
        splitIntoScatterChars(document.querySelector('.hero-buttons .btn-primary span'), 120);
        splitIntoScatterChars(document.querySelector('.hero-buttons .btn-secondary span'), 160);
        splitIntoScatterChars(document.querySelector('.hero-scroll-indicator span'), 200);

        const blockSelectors = [
            '.greeting-line',
            '.hero-subtitle',
            '.hero-buttons .btn-primary',
            '.hero-buttons .btn-secondary',
            '.scroll-mouse'
        ];
        blockSelectors.forEach(function (sel, i) {
            const el = document.querySelector(sel);
            if (!el) return;
            el.classList.add('hero-scatter-block');
            const r1 = deterministicRand(300 + i * 11);
            const r2 = deterministicRand(350 + i * 17);
            scatterItems.push({
                el: el,
                dx: (r1 - 0.5) * 140,
                dy: -(190 + r2 * 240),
                rot: (r1 - 0.5) * 10,
                delay: i * 0.04
            });
        });
    }

    initHeroScatterElements();

    let aboutStageShown = false;

    function isPinnedStageActive() {
        return heroStage && heroStage.offsetHeight > window.innerHeight + 120;
    }

    function updateStageAndNav() {
        const scrollY = window.scrollY;

        if (scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const docProgress = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;
        document.getElementById('scrollProgress').style.width = docProgress + '%';

        // Stage progress p in [0, 1]
        const pinned = isPinnedStageActive();
        let p = 0;
        if (heroStage) {
            const runway = pinned ? (heroStage.offsetHeight - window.innerHeight) : (window.innerHeight * 0.72);
            p = clamp(scrollY / Math.max(1, runway), 0, 1);
        }

        if (portrait3d) {
            portrait3d.setScrollProgress(p);
        }

        // Phase 1 (p: 0 -> 0.52): Scatter every hero letter, button, and block upward completely
        const heroP = clamp(p / 0.52, 0, 1);
        for (let i = 0; i < scatterItems.length; i++) {
            const item = scatterItems[i];
            if (heroP <= 0.002) {
                if (item.el.style.transform) item.el.style.transform = '';
                if (item.el.style.opacity) item.el.style.opacity = '';
                continue;
            }
            const localP = clamp((heroP - item.delay * 0.35) / (1 - item.delay * 0.35), 0, 1);
            const ease = localP * localP * (2.2 - 1.2 * localP);
            const tx = (item.dx * ease).toFixed(1);
            const ty = (item.dy * ease).toFixed(1);
            const rot = (item.rot * ease).toFixed(1);
            const alpha = clamp(1 - localP * 1.15, 0, 1);

            item.el.style.transform = 'translate3d(' + tx + 'px, ' + ty + 'px, 0) rotate(' + rot + 'deg)';
            item.el.style.opacity = alpha.toFixed(3);
        }

        if (heroSection) {
            const heroDone = pinned && p >= 0.54;
            heroSection.classList.toggle('is-hidden-stage', heroDone);
            heroSection.style.visibility = heroDone ? 'hidden' : 'visible';
        }

        // Phase 2 (p: 0.56 -> 0.94): Reveal About only after Home finishes scattering away
        if (aboutSection) {
            if (pinned) {
                const rawA = clamp((p - 0.56) / 0.38, 0, 1);
                const easedA = 1 - Math.pow(1 - rawA, 3);
                aboutSection.style.opacity = easedA.toFixed(3);
                aboutSection.style.visibility = rawA > 0.005 ? 'visible' : 'hidden';
                aboutSection.style.transform =
                    'translate3d(0, ' + ((1 - easedA) * 24).toFixed(1) + 'px, 0) scale(' + (0.97 + 0.03 * easedA).toFixed(4) + ')';
                aboutSection.classList.toggle('stage-active', p >= 0.62);

                if (p >= 0.60 && !aboutStageShown) {
                    aboutStageShown = true;
                    aboutSection.querySelectorAll('.reveal-up, .reveal-left, .reveal-right').forEach(function (el) {
                        el.classList.add('revealed');
                    });
                    aboutSection.querySelectorAll('.stat-number:not(.stat-static)').forEach(function (counter) {
                        animateCounter(counter);
                    });
                } else if (p < 0.48 && aboutStageShown) {
                    aboutStageShown = false;
                    aboutSection.querySelectorAll('.reveal-up, .reveal-left, .reveal-right').forEach(function (el) {
                        el.classList.remove('revealed');
                    });
                    aboutSection.querySelectorAll('.stat-number:not(.stat-static)').forEach(function (counter) {
                        counter.textContent = '0';
                        counter.dataset.isCounting = 'false';
                    });
                }
            } else {
                aboutSection.style.opacity = '';
                aboutSection.style.visibility = '';
                aboutSection.style.transform = '';
                aboutSection.classList.add('stage-active');
            }
        }

        // Active nav link
        let currentSection = '';
        if (pinned && heroStage && scrollY < heroStage.offsetHeight - window.innerHeight * 0.35) {
            currentSection = p >= 0.56 ? 'about' : 'home';
        } else {
            sections.forEach(function (section) {
                if (pinned && (section.id === 'home' || section.id === 'about')) return;
                const sectionTop = section.offsetTop - 150;
                if (scrollY >= sectionTop) {
                    currentSection = section.getAttribute('id');
                }
            });
            if (!currentSection && pinned) currentSection = 'about';
        }

        navLinksAll.forEach(function (link) {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + currentSection) {
                link.classList.add('active');
            }
        });
    }

    window.addEventListener('scroll', updateStageAndNav, { passive: true });
    window.addEventListener('resize', updateStageAndNav);
    updateStageAndNav();

    /* ----------------------------------------
       6. HAMBURGER MENU
       ---------------------------------------- */
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('navLinks');

    hamburger.addEventListener('click', function () {
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('active');
    });

    hamburger.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('active');
        }
    });

    navLinks.querySelectorAll('.nav-link').forEach(function (link) {
        link.addEventListener('click', function () {
            hamburger.classList.remove('active');
            navLinks.classList.remove('active');
        });
    });

    /* ----------------------------------------
       7. SCROLL REVEAL (IntersectionObserver)
       Reversible on scroll up and down
       ---------------------------------------- */
    const revealElements = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');

    const revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                const delay = entry.target.dataset.delay || 0;
                setTimeout(function () {
                    entry.target.classList.add('revealed');
                }, delay);
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(function (el) {
        if (isPinnedStageActive() && aboutSection && aboutSection.contains(el)) return;
        const parent = el.parentElement;
        const siblings = parent.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');
        const idx = Array.from(siblings).indexOf(el);
        if (idx > 0) {
            el.dataset.delay = idx * 100;
        }
        revealObserver.observe(el);
    });

    /* ----------------------------------------
       8. COUNTER ANIMATION (Reversible)
       ---------------------------------------- */
    const counters = document.querySelectorAll('.stat-number:not(.stat-static), .dsa-stat-number');

    const counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
            } else {
                // Reset counter when out of view so it counts up again on re-entry
                entry.target.textContent = '0';
                entry.target.dataset.isCounting = 'false';
            }
        });
    }, {
        threshold: 0.25
    });

    counters.forEach(function (counter) {
        if (isPinnedStageActive() && aboutSection && aboutSection.contains(counter)) return;
        counterObserver.observe(counter);
    });

    function animateCounter(el) {
        if (el.dataset.isCounting === 'true') return;
        el.dataset.isCounting = 'true';

        const target = parseFloat(el.dataset.target);
        const decimals = parseInt(el.dataset.decimals) || 0;
        const suffix = el.dataset.suffix || '';
        const duration = 1600;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            const currentVal = eased * target;

            if (decimals > 0) {
                el.textContent = currentVal.toFixed(decimals) + suffix;
            } else {
                el.textContent = Math.floor(currentVal) + suffix;
            }

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                el.textContent = (decimals > 0 ? target.toFixed(decimals) : target) + suffix;
                el.dataset.isCounting = 'false';
            }
        }
        requestAnimationFrame(updateCounter);
    }

    /* ----------------------------------------
       9. SUBTLE GLASS GLARE (Cards stay still)
       ---------------------------------------- */
    if (canHover && !prefersReducedMotion) {
        document.querySelectorAll('.glass-card').forEach(function (card) {
            card.addEventListener('pointermove', function (e) {
                const rect = card.getBoundingClientRect();
                const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
                const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
                card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
                card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
            });
        });
    }

    /* ----------------------------------------
       10. SMOOTH SCROLL FOR NAV LINKS
       ---------------------------------------- */
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            e.preventDefault();

            if (targetId === '#home') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            if (targetId === '#about' && isPinnedStageActive() && heroStage) {
                const aboutTarget = heroStage.offsetTop + heroStage.offsetHeight - window.innerHeight;
                window.scrollTo({ top: aboutTarget, behavior: 'smooth' });
                return;
            }

            const targetEl = document.querySelector(targetId);
            if (targetEl) {
                const offset = 80;
                const top = targetEl.getBoundingClientRect().top + window.scrollY - offset;
                window.scrollTo({ top: top, behavior: 'smooth' });
            }
        });
    });

    /* ----------------------------------------
       13. CONTACT FORM HANDLING (FormSubmit + mailto fallback)
       ---------------------------------------- */
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        const submitButton = contactForm.querySelector('.form-submit');
        const submitLabel = contactForm.querySelector('.form-submit span');
        const formStatus = document.getElementById('formStatus');
        const RECIPIENT_EMAIL = 'mdtariqbist@gmail.com';
        const FORMSUBMIT_ENDPOINT = 'https://formsubmit.co/ajax/' + RECIPIENT_EMAIL;
        const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        contactForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const honey = document.getElementById('formHoney');
            if (honey && honey.value) return;

            const name = document.getElementById('formName').value.trim();
            const email = document.getElementById('formEmail').value.trim();
            const message = document.getElementById('formMessage').value.trim();

            if (name.length < 2) {
                if (formStatus) {
                    formStatus.textContent = 'Enter your name';
                    formStatus.className = 'form-status is-error';
                }
                document.getElementById('formName').focus();
                return;
            }
            if (!EMAIL_REGEX.test(email)) {
                if (formStatus) {
                    formStatus.textContent = 'Enter a valid email address';
                    formStatus.className = 'form-status is-error';
                }
                document.getElementById('formEmail').focus();
                return;
            }
            if (message.length < 10) {
                if (formStatus) {
                    formStatus.textContent = 'Enter a message (at least 10 characters)';
                    formStatus.className = 'form-status is-error';
                }
                document.getElementById('formMessage').focus();
                return;
            }

            const originalText = submitLabel.textContent;
            submitButton.disabled = true;
            submitLabel.textContent = 'Sending...';
            if (formStatus) {
                formStatus.textContent = '';
                formStatus.className = 'form-status';
            }

            try {
                const res = await fetch(FORMSUBMIT_ENDPOINT, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        name: name,
                        email: email,
                        message: message,
                        _subject: 'Portfolio Message from ' + name,
                        _replyto: email,
                        _template: 'table'
                    })
                });
                const data = await res.json().catch(function () { return {}; });
                if (!res.ok || data.success === 'false' || data.success === false) {
                    throw new Error(data.message || 'Form endpoint unavailable');
                }

                submitLabel.textContent = 'Message Sent!';
                if (formStatus) {
                    formStatus.textContent = 'Thanks! Your message was sent to ' + RECIPIENT_EMAIL + '.';
                    formStatus.classList.add('is-success');
                }
                contactForm.reset();
            } catch (err) {
                const subject = encodeURIComponent('Portfolio Contact from ' + name);
                const body = encodeURIComponent(
                    'Name: ' + name + '\nEmail: ' + email + '\n\nMessage:\n' + message
                );
                window.location.href = 'mailto:' + RECIPIENT_EMAIL + '?subject=' + subject + '&body=' + body;

                submitLabel.textContent = 'Open Email App';
                if (formStatus) {
                    formStatus.textContent = 'Opening your email app to send directly to ' + RECIPIENT_EMAIL + '.';
                    formStatus.classList.add('is-fallback');
                }
            } finally {
                submitButton.disabled = false;
                setTimeout(function () {
                    submitLabel.textContent = originalText;
                }, 3500);
            }
        });
    }

    /* ----------------------------------------
       14. BACK TO TOP
       ---------------------------------------- */
    const backToTop = document.getElementById('backToTop');
    if (backToTop) {
        backToTop.addEventListener('click', function (e) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* ----------------------------------------
       15. PROJECT FILTERING
       ---------------------------------------- */
    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('.project-card');

    filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            const filter = btn.dataset.filter || 'all';
            filterButtons.forEach(function (b) {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });

            projectCards.forEach(function (card) {
                const categories = (card.dataset.category || '').split(/\s+/);
                const matches = filter === 'all' || categories.indexOf(filter) !== -1;
                card.classList.toggle('is-hidden', !matches);
                if (matches) {
                    card.classList.add('revealed');
                }
            });
        });
    });

    /* ----------------------------------------
       16. INTERACTIVE CASE STUDY MODAL
       ---------------------------------------- */
    const PROJECT_DATA = {
        synopse: {
            category: 'AI Agent · CLI',
            date: 'Dec 2026',
            title: 'Synopse — CLI Conversational AI Agent',
            summary: 'A multi-turn terminal AI assistant built in Python with the OpenAI SDK. Configurable for any OpenAI-compatible endpoint via environment variables, engineered for real-time streaming and reliable chained tool execution.',
            highlights: [
                'Implemented real-time token streaming with incremental delta assembly for both assistant text and fragmented tool-call payloads.',
                'Built an iterative function-calling loop with JSON Schema tool definitions and a 10-round safety cap for chained tool execution with graceful fallback.',
                'Integrated live tools for DuckDuckGo web search (DDGS), city weather via the wttr.in REST API (with timeouts and HTTP error handling), and local date/time.',
                'Designed dictionary-based tool dispatching with JSON argument parsing, structured error handling, and toggleable debug logging.'
            ],
            tech: ['Python', 'OpenAI SDK', 'REST APIs', 'JSON Schema', 'DuckDuckGo Search (DDGS)', 'python-dotenv'],
            github: 'https://github.com/mdtariqueahamad/synopse',
            live: null
        },
        wedding: {
            category: 'Full-Stack · 3D Web',
            date: 'Production · 200+ Guests',
            title: 'Wedding Invitation Platform',
            summary: 'A private, personalized 3D event invitation website built for 200+ real guests — focused on seamless passwordless privacy, broad device performance, bilingual presentation, and protected admin workflows.',
            highlights: [
                'Solved invite privacy with per-guest access, issuing each of the 200+ guests a unique code tied to their invitation and backed by database validation.',
                'Designed a URL-based access flow that maps unique invite links to secure sessions and redirects to a masked URL — eliminating passwords while protecting guest data.',
                'Optimized the Three.js 3D experience with device capability detection, capped pixel ratio, reduced-motion support, and graceful WebGL fallbacks across devices.',
                'Implemented a secure admin workflow protected by a 6-digit authenticator code (2FA).',
                'Added custom WhatsApp and Instagram link previews plus automatic English-to-Urdu name translation for bilingual guest support.'
            ],
            tech: ['React', 'Three.js', 'Tailwind CSS', 'MongoDB', 'Vercel'],
            github: null,
            live: null
        },
        omnibin: {
            category: 'IoT · Hackathon Winner',
            date: 'May 2026 · 2nd Place',
            title: 'OmniBin — Smart Waste Management',
            summary: 'Led a 5-member team at BGI Hackathon 2026 to build an end-to-end IoT waste monitoring and optimization platform — winning 2nd Place against 600+ teams and 2,800+ participants.',
            highlights: [
                'Built an end-to-end IoT waste management system connecting ESP32 sensor nodes with a FastAPI backend and a live Google Maps dashboard.',
                'Implemented AI-based waste classification and dynamic route optimization, cutting projected collection costs by 35%.',
                'Engineered RESTful APIs with MongoDB integration for real-time monitoring across 100+ bin locations with threshold-based overflow alerts.',
                'Designed a responsive web dashboard featuring live fill-level visualization and predictive overflow analytics.'
            ],
            tech: ['Python', 'FastAPI', 'ESP32', 'MongoDB', 'JavaScript', 'Google Maps API'],
            github: 'https://github.com/mdtariqueahamad/omnibintest',
            live: 'https://omnibin.vercel.app/'
        }
    };

    const modal = document.getElementById('projectModal');
    const modalClose = document.getElementById('modalClose');
    const modalCategory = document.getElementById('modalCategory');
    const modalDate = document.getElementById('modalDate');
    const modalTitle = document.getElementById('modalTitle');
    const modalSummary = document.getElementById('modalSummary');
    const modalHighlights = document.getElementById('modalHighlights');
    const modalTech = document.getElementById('modalTech');
    const modalActions = document.getElementById('modalActions');
    let lastFocusedEl = null;

    function openProjectModal(key) {
        const data = PROJECT_DATA[key];
        if (!data || !modal) return;
        lastFocusedEl = document.activeElement;

        modalCategory.textContent = data.category;
        modalDate.textContent = data.date;
        modalTitle.textContent = data.title;
        modalSummary.textContent = data.summary;

        modalHighlights.innerHTML = '';
        data.highlights.forEach(function (item) {
            const li = document.createElement('li');
            li.textContent = item;
            modalHighlights.appendChild(li);
        });

        modalTech.innerHTML = '';
        data.tech.forEach(function (tag) {
            const span = document.createElement('span');
            span.className = 'tech-tag';
            span.textContent = tag;
            modalTech.appendChild(span);
        });

        modalActions.innerHTML = '';
        if (data.github) {
            const gh = document.createElement('a');
            gh.href = data.github;
            gh.target = '_blank';
            gh.rel = 'noopener noreferrer';
            gh.className = 'btn btn-secondary';
            gh.innerHTML = '<span>View Source on GitHub</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>';
            modalActions.appendChild(gh);
        }
        if (data.live) {
            const live = document.createElement('a');
            live.href = data.live;
            live.target = '_blank';
            live.rel = 'noopener noreferrer';
            live.className = 'btn btn-primary';
            live.innerHTML = '<span>Open Live Demo</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
            modalActions.appendChild(live);
        }
        if (!data.github && !data.live) {
            const note = document.createElement('span');
            note.className = 'private-pill';
            note.textContent = 'Private production deployment for 200+ invited guests.';
            modalActions.appendChild(note);
        }

        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if (modalClose) modalClose.focus();
    }

    function closeProjectModal() {
        if (!modal || !modal.classList.contains('is-open')) return;
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = 'auto';
        if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
            lastFocusedEl.focus();
        }
    }

    document.querySelectorAll('[data-open-modal]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            openProjectModal(btn.dataset.openModal);
        });
    });

    if (modalClose) {
        modalClose.addEventListener('click', closeProjectModal);
    }

    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeProjectModal();
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeProjectModal();
    });

    /* ----------------------------------------
       17. CLICK-TO-COPY WITH TOAST FEEDBACK
       ---------------------------------------- */
    const copyToast = document.getElementById('copyToast');
    let toastTimer = null;

    function showToast(text) {
        if (!copyToast) return;
        copyToast.textContent = text;
        copyToast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            copyToast.classList.remove('is-visible');
        }, 2000);
    }

    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
            const value = btn.dataset.copy;
            if (!value) return;
            try {
                await navigator.clipboard.writeText(value);
                showToast('Copied: ' + value);
            } catch (err) {
                const ta = document.createElement('textarea');
                ta.value = value;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try {
                    document.execCommand('copy');
                    showToast('Copied: ' + value);
                } catch (e) {
                    showToast('Copy failed — please select manually');
                }
                document.body.removeChild(ta);
            }
        });
    });

    /* ----------------------------------------
       18. CLEAN END OF MODULE
       ---------------------------------------- */
})();

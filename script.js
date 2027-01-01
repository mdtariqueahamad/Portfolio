/* ============================================
   PORTFOLIO — script.js
   MD Tarique Ahamad
   Pure vanilla JS: curtain preloader, WebGL portrait
   scroll dispersion, sliding nav pill, reveals,
   slide-over case-study drawer, magnetic CTAs,
   atmosphere sheen, counters, form & copy toast.
   ============================================ */

(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

    /* ----------------------------------------
       1. PORTRAIT INIT & FAST CURTAIN PRELOADER
       ---------------------------------------- */
    let portrait3d = null;
    const scatterCanvas = document.getElementById('scatterCanvas');
    if (scatterCanvas && window.ScatterPortrait3D) {
        portrait3d = new window.ScatterPortrait3D({
            canvas: scatterCanvas,
            imageSrc: 'photo.png'
        });
    }

    const preloader = document.getElementById('preloader');
    const preloaderFill = document.getElementById('preloaderFill');
    let heroReady = false;

    function finishPreloader() {
        if (heroReady) return;
        heroReady = true;
        if (preloaderFill) preloaderFill.style.width = '100%';
        setTimeout(() => {
            if (preloader) preloader.classList.add('is-done');
            document.body.classList.remove('is-locked');
            document.body.classList.add('is-ready');
            updateNavIndicator();
        }, prefersReducedMotion ? 0 : 180);
    }

    if (prefersReducedMotion || !preloader) {
        finishPreloader();
    } else {
        document.body.classList.add('is-locked');
        let progress = 0;
        const tick = () => {
            progress = Math.min(100, progress + 22 + Math.random() * 24);
            if (preloaderFill) preloaderFill.style.width = progress.toFixed(0) + '%';
            if (progress < 100) {
                setTimeout(tick, 120);
            } else {
                finishPreloader();
            }
        };
        setTimeout(tick, 100);
        // Hard cap so recruiters are never blocked waiting
        setTimeout(finishPreloader, 1100);
    }

    /* ----------------------------------------
       2. SCROLL CHOREOGRAPHY: PROGRESS, HEADER,
          SLIDING NAV PILL & HERO PARALLAX
       ---------------------------------------- */
    const progressBar = document.getElementById('progressBar');
    const siteHeader = document.getElementById('siteHeader');
    const heroSection = document.getElementById('home');
    const heroInner = document.getElementById('heroInner');
    const heroPortrait = document.getElementById('heroPortrait');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const navIndicator = document.getElementById('navIndicator');
    const navCenter = document.getElementById('navCenter');
    const sections = ['work', 'about', 'stack', 'credentials', 'contact']
        .map((id) => document.getElementById(id))
        .filter(Boolean);

    let activeNavId = '';

    function updateNavIndicator() {
        if (!navIndicator || !navCenter) return;
        const activeLink = navLinks.find((l) => l.dataset.nav === activeNavId);
        if (!activeLink) {
            navIndicator.style.opacity = '0';
            return;
        }
        const parentRect = navCenter.getBoundingClientRect();
        const linkRect = activeLink.getBoundingClientRect();
        const offsetX = linkRect.left - parentRect.left - 4;
        navIndicator.style.width = linkRect.width + 'px';
        navIndicator.style.transform = 'translate3d(' + offsetX.toFixed(1) + 'px, 0, 0)';
        navIndicator.style.opacity = '1';
    }

    function setActiveNav(id) {
        if (id === activeNavId) return;
        activeNavId = id;
        navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.dataset.nav === id);
        });
        updateNavIndicator();
    }

    let scrollRaf = false;
    function onScrollFrame() {
        scrollRaf = false;
        const y = window.scrollY;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

        if (progressBar) {
            progressBar.style.transform = 'scaleX(' + clamp(y / maxScroll, 0, 1).toFixed(4) + ')';
        }

        if (siteHeader) {
            siteHeader.classList.toggle('is-scrolled', y > 36);
        }

        // Smooth hero parallax & WebGL point-cloud dispersion
        if (heroSection) {
            const heroH = Math.max(480, heroSection.offsetHeight);
            const p = clamp(y / (heroH * 0.92), 0, 1);

            if (portrait3d) {
                const mobileIntact = window.innerWidth <= 960;
                portrait3d.setScrollProgress((prefersReducedMotion || mobileIntact) ? 0 : p);
            }

            if (!prefersReducedMotion && window.innerWidth > 960) {
                if (heroInner) {
                    heroInner.style.transform = 'translate3d(0, ' + (p * -54).toFixed(1) + 'px, 0)';
                    heroInner.style.opacity = clamp(1 - p * 1.15, 0, 1).toFixed(3);
                }
                if (heroPortrait) {
                    heroPortrait.style.transform = 'translate3d(0, ' + (p * 32).toFixed(1) + 'px, 0)';
                }
            } else {
                if (heroInner) {
                    heroInner.style.transform = '';
                    heroInner.style.opacity = '';
                }
                if (heroPortrait) {
                    heroPortrait.style.transform = '';
                }
            }
        }

        // Active section tracking
        const probe = y + Math.min(260, window.innerHeight * 0.34);
        let current = '';
        for (let i = 0; i < sections.length; i++) {
            const s = sections[i];
            if (probe >= s.offsetTop) {
                current = s.id;
            }
        }
        // Highlight contact cleanly when reaching very bottom of page
        if (y + window.innerHeight >= document.documentElement.scrollHeight - 24) {
            current = 'contact';
        }
        setActiveNav(current);
    }

    function requestScrollFrame() {
        if (scrollRaf) return;
        scrollRaf = true;
        requestAnimationFrame(onScrollFrame);
    }

    window.addEventListener('scroll', requestScrollFrame, { passive: true });
    window.addEventListener('resize', () => {
        requestScrollFrame();
        updateNavIndicator();
    });
    onScrollFrame();

    /* ----------------------------------------
       3. SMOOTH ANCHOR SCROLL
       ---------------------------------------- */
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (!target) return;
            e.preventDefault();
            closeMobileNav();
            if (href === '#home') {
                window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                return;
            }
            const top = target.getBoundingClientRect().top + window.scrollY - 64;
            window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        });
    });

    /* ----------------------------------------
       4. MOBILE NAVIGATION DRAWER
       ---------------------------------------- */
    const menuToggle = document.getElementById('menuToggle');
    const mobileNav = document.getElementById('mobileNav');

    function closeMobileNav() {
        if (!menuToggle || !mobileNav || !mobileNav.classList.contains('is-open')) return;
        menuToggle.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileNav.classList.remove('is-open');
        mobileNav.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-locked');
    }

    if (menuToggle && mobileNav) {
        menuToggle.addEventListener('click', () => {
            const willOpen = !mobileNav.classList.contains('is-open');
            menuToggle.classList.toggle('is-open', willOpen);
            menuToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            mobileNav.classList.toggle('is-open', willOpen);
            mobileNav.setAttribute('aria-hidden', willOpen ? 'false' : 'true');
            document.body.classList.toggle('is-locked', willOpen);
        });
    }

    /* ----------------------------------------
       5. SCROLL REVEALS & METRIC COUNTERS
       ---------------------------------------- */
    const revealNodes = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

        revealNodes.forEach((el) => io.observe(el));
    } else {
        revealNodes.forEach((el) => el.classList.add('is-visible'));
    }

    // Count-up stats (default HTML already holds final numbers so fast jumps never show 0)
    const counters = document.querySelectorAll('[data-count]');
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
        const cio = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                cio.unobserve(el);
                const target = parseFloat(el.dataset.count);
                const decimals = parseInt(el.dataset.decimals || '0', 10);
                const suffix = el.dataset.suffix || '';
                const start = performance.now();
                const duration = 1200;

                const step = (now) => {
                    const t = clamp((now - start) / duration, 0, 1);
                    const eased = 1 - Math.pow(1 - t, 3);
                    const val = target * eased;
                    el.textContent = (decimals > 0 ? val.toFixed(decimals) : Math.floor(val)) + suffix;
                    if (t < 1) {
                        requestAnimationFrame(step);
                    } else {
                        el.textContent = (decimals > 0 ? target.toFixed(decimals) : target) + suffix;
                    }
                };
                requestAnimationFrame(step);
            });
        }, { threshold: 0.3 });

        counters.forEach((el) => cio.observe(el));
    }

    /* ----------------------------------------
       6. SLIDE-OVER CASE STUDY DRAWER
       ---------------------------------------- */
    const projectsBundle = window.PORTFOLIO_PROJECTS || { order: [], items: {} };
    const drawerBackdrop = document.getElementById('drawerBackdrop');
    const drawerPanel = document.getElementById('drawerPanel');
    const drawerClose = document.getElementById('drawerClose');
    const drawerScroll = document.getElementById('drawerScroll');
    const drawerCategory = document.getElementById('drawerCategory');
    const drawerDate = document.getElementById('drawerDate');
    const drawerTitle = document.getElementById('drawerTitle');
    const drawerSummary = document.getElementById('drawerSummary');
    const drawerStats = document.getElementById('drawerStats');
    const drawerHighlights = document.getElementById('drawerHighlights');
    const drawerTech = document.getElementById('drawerTech');
    const drawerLinks = document.getElementById('drawerLinks');
    const drawerPrev = document.getElementById('drawerPrev');
    const drawerNext = document.getElementById('drawerNext');

    let currentProjectKey = null;
    let lastFocused = null;

    function renderDrawer(key) {
        const data = projectsBundle.items[key];
        if (!data) return;
        currentProjectKey = key;

        drawerCategory.textContent = data.category;
        drawerDate.textContent = data.date;
        drawerTitle.textContent = data.title;
        drawerSummary.textContent = data.summary;

        drawerStats.innerHTML = '';
        (data.stats || []).forEach((s) => {
            const box = document.createElement('div');
            box.className = 'drawer-stat';
            const val = document.createElement('div');
            val.className = 'drawer-stat-val';
            val.textContent = s.value;
            const lbl = document.createElement('div');
            lbl.className = 'drawer-stat-lbl';
            lbl.textContent = s.label;
            box.append(val, lbl);
            drawerStats.appendChild(box);
        });

        drawerHighlights.innerHTML = '';
        (data.highlights || []).forEach((h) => {
            const li = document.createElement('li');
            li.textContent = h;
            drawerHighlights.appendChild(li);
        });

        drawerTech.innerHTML = '';
        (data.tech || []).forEach((t) => {
            const tag = document.createElement('span');
            tag.className = 'tag';
            tag.textContent = t;
            drawerTech.appendChild(tag);
        });

        drawerLinks.innerHTML = '';
        if (data.github) {
            const gh = document.createElement('a');
            gh.href = data.github;
            gh.target = '_blank';
            gh.rel = 'noopener noreferrer';
            gh.className = 'btn btn-secondary';
            gh.innerHTML = '<span>View on GitHub</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>';
            drawerLinks.appendChild(gh);
        }
        if (data.live) {
            const live = document.createElement('a');
            live.href = data.live;
            live.target = '_blank';
            live.rel = 'noopener noreferrer';
            live.className = 'btn btn-primary';
            live.innerHTML = '<span>Open Live Demo</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
            drawerLinks.appendChild(live);
        }
        if (data.privateNote) {
            const p = document.createElement('p');
            p.className = 'work-private';
            p.textContent = data.privateNote;
            drawerLinks.appendChild(p);
        }

        if (drawerScroll) drawerScroll.scrollTop = 0;
    }

    function openDrawer(key) {
        if (!drawerPanel || !drawerBackdrop || !projectsBundle.items[key]) return;
        lastFocused = document.activeElement;
        renderDrawer(key);
        drawerBackdrop.classList.add('is-open');
        drawerBackdrop.setAttribute('aria-hidden', 'false');
        drawerPanel.classList.add('is-open');
        drawerPanel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-locked');
        if (drawerClose) drawerClose.focus();
    }

    function closeDrawer() {
        if (!drawerPanel || !drawerPanel.classList.contains('is-open')) return;
        drawerBackdrop.classList.remove('is-open');
        drawerBackdrop.setAttribute('aria-hidden', 'true');
        drawerPanel.classList.remove('is-open');
        drawerPanel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-locked');
        if (lastFocused && typeof lastFocused.focus === 'function') {
            lastFocused.focus();
        }
    }

    function stepProject(delta) {
        const order = projectsBundle.order;
        if (!order.length || !currentProjectKey) return;
        const idx = order.indexOf(currentProjectKey);
        const nextIdx = (idx + delta + order.length) % order.length;
        renderDrawer(order[nextIdx]);
    }

    document.querySelectorAll('[data-open-drawer]').forEach((btn) => {
        btn.addEventListener('click', () => openDrawer(btn.dataset.openDrawer));
    });

    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);
    if (drawerPrev) drawerPrev.addEventListener('click', () => stepProject(-1));
    if (drawerNext) drawerNext.addEventListener('click', () => stepProject(1));

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeDrawer();
            closeMobileNav();
        } else if (drawerPanel && drawerPanel.classList.contains('is-open')) {
            if (e.key === 'ArrowRight') stepProject(1);
            if (e.key === 'ArrowLeft') stepProject(-1);
        }
    });

    /* ----------------------------------------
       7. POINTER ATMOSPHERE, SHEEN & MAGNETIC CTAs
       ---------------------------------------- */
    if (canHover && !prefersReducedMotion) {
        // Subtle surface sheen
        document.querySelectorAll('.sheen-surface').forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
                const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
                card.style.setProperty('--mx', x.toFixed(1) + '%');
                card.style.setProperty('--my', y.toFixed(1) + '%');
            }, { passive: true });
        });

        // Subtle magnetic pull on hero CTAs
        document.querySelectorAll('[data-magnetic]').forEach((btn) => {
            btn.addEventListener('pointermove', (e) => {
                const r = btn.getBoundingClientRect();
                const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.14;
                const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.18;
                btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
            });
            btn.addEventListener('pointerleave', () => {
                btn.style.transform = '';
            });
        });

        // Smooth ambient warm halo following pointer
        const lightEl = document.getElementById('atmosphereLight');
        if (lightEl) {
            let lx = window.innerWidth * 0.5;
            let ly = window.innerHeight * 0.35;
            let tx = lx;
            let ty = ly;
            let raf = null;
            let on = false;

            const loop = () => {
                lx += (tx - lx) * 0.08;
                ly += (ty - ly) * 0.08;
                lightEl.style.setProperty('--px', lx.toFixed(1) + 'px');
                lightEl.style.setProperty('--py', ly.toFixed(1) + 'px');
                if (Math.hypot(tx - lx, ty - ly) > 0.6) {
                    raf = requestAnimationFrame(loop);
                } else {
                    raf = null;
                }
            };

            window.addEventListener('pointermove', (e) => {
                tx = e.clientX;
                ty = e.clientY;
                if (!on) {
                    on = true;
                    lx = tx;
                    ly = ty;
                    lightEl.style.setProperty('--light-on', '1');
                }
                if (!raf) raf = requestAnimationFrame(loop);
            }, { passive: true });

            document.addEventListener('mouseleave', () => {
                on = false;
                lightEl.style.setProperty('--light-on', '0');
            });
        }
    }

    /* ----------------------------------------
       8. CONTACT FORM (FormSubmit AJAX + mailto fallback)
       ---------------------------------------- */
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        const submitBtn = contactForm.querySelector('.contact-submit');
        const submitLabel = submitBtn.querySelector('span');
        const statusEl = document.getElementById('formStatus');
        const RECIPIENT = 'mdtariqbist@gmail.com';
        const ENDPOINT = 'https://formsubmit.co/ajax/' + RECIPIENT;
        const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        const setStatus = (text, cls) => {
            if (!statusEl) return;
            statusEl.textContent = text;
            statusEl.className = 'form-status' + (cls ? ' ' + cls : '');
        };

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const honey = document.getElementById('formHoney');
            if (honey && honey.value) return;

            const name = document.getElementById('formName').value.trim();
            const email = document.getElementById('formEmail').value.trim();
            const message = document.getElementById('formMessage').value.trim();

            if (name.length < 2) {
                setStatus('Please enter your name.', 'is-error');
                document.getElementById('formName').focus();
                return;
            }
            if (!EMAIL_RE.test(email)) {
                setStatus('Please enter a valid email address.', 'is-error');
                document.getElementById('formEmail').focus();
                return;
            }
            if (message.length < 10) {
                setStatus('Please share a brief message (at least 10 characters).', 'is-error');
                document.getElementById('formMessage').focus();
                return;
            }

            const original = submitLabel.textContent;
            submitBtn.disabled = true;
            submitLabel.textContent = 'Sending...';
            setStatus('', '');

            try {
                const res = await fetch(ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({
                        name,
                        email,
                        message,
                        _subject: 'Portfolio Inquiry from ' + name,
                        _replyto: email,
                        _template: 'table'
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || data.success === 'false' || data.success === false) {
                    throw new Error(data.message || 'Endpoint unavailable');
                }
                submitLabel.textContent = 'Sent!';
                setStatus('Thanks — your message was sent to ' + RECIPIENT + '.', 'is-success');
                contactForm.reset();
            } catch (err) {
                const subject = encodeURIComponent('Portfolio Contact from ' + name);
                const body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\nMessage:\n' + message);
                window.location.href = 'mailto:' + RECIPIENT + '?subject=' + subject + '&body=' + body;
                submitLabel.textContent = 'Opening Email';
                setStatus('Opening your email app to message ' + RECIPIENT + ' directly.', '');
            } finally {
                submitBtn.disabled = false;
                setTimeout(() => { submitLabel.textContent = original; }, 3200);
            }
        });
    }

    /* ----------------------------------------
       9. CLICK-TO-COPY WITH TOAST
       ---------------------------------------- */
    const toast = document.getElementById('toast');
    let toastTimer = null;

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2100);
    }

    document.querySelectorAll('[data-copy]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const val = btn.dataset.copy;
            if (!val) return;
            try {
                await navigator.clipboard.writeText(val);
                showToast('Copied: ' + val);
            } catch (err) {
                const ta = document.createElement('textarea');
                ta.value = val;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try {
                    document.execCommand('copy');
                    showToast('Copied: ' + val);
                } catch (e) {
                    showToast('Could not copy automatically');
                }
                document.body.removeChild(ta);
            }
        });
    });
})();

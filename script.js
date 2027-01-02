/* ============================================
   PORTFOLIO INTERACTIONS — Obsidian Editorial
   Pure vanilla JS: 210k WebGL stippled portrait,
   sliding nav pill, letter-flip hover micro-motion,
   hybrid stack accordion, reveals, counters,
   slide-over drawer, pointer sheen, form & toast.
   ============================================ */

(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

    /* ----------------------------------------
       1. <MTA/> CIRCULAR WORMHOLE INTRO & PORTRAIT PLOT
       Always returns cleanly to Hero top on refresh so
       particles and hero copy burst straight from <MTA/>.
       ---------------------------------------- */
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    if (!window.location.hash) {
        window.scrollTo(0, 0);
    }

    let portrait3d = null;
    const scatterCanvas = document.getElementById('scatterCanvas');
    const preloader = document.getElementById('preloader');
    const shouldRunIntro = !prefersReducedMotion && Boolean(preloader);

    if (scatterCanvas && window.ScatterPortrait3D) {
        portrait3d = new window.ScatterPortrait3D({
            canvas: scatterCanvas,
            imageSrc: 'photo.png',
            startCollapsed: shouldRunIntro
        });
    }

    function computeHeroThrowOrigins() {
        const cx = window.innerWidth * 0.5;
        const cy = window.innerHeight * 0.5;
        const items = document.querySelectorAll('.hero-copy > *');
        items.forEach((el, idx) => {
            const rect = el.getBoundingClientRect();
            const dx = cx - (rect.left + rect.width * 0.5);
            const dy = cy - (rect.top + rect.height * 0.5);
            el.style.setProperty('--throw-x', dx.toFixed(1) + 'px');
            el.style.setProperty('--throw-y', dy.toFixed(1) + 'px');
            el.style.setProperty('--throw-delay', (idx * 85) + 'ms');
        });
    }

    function finishIntro() {
        document.body.classList.remove('is-intro', 'is-locked');
        if (preloader) {
            preloader.classList.add('is-done');
            setTimeout(() => preloader.classList.add('is-hidden'), 680);
        }
        updateNavIndicator();
    }

    if (!shouldRunIntro) {
        if (preloader) preloader.classList.add('is-hidden');
        document.body.classList.remove('is-intro', 'is-locked');
    } else {
        // Measure exact resting positions at scroll=0 BEFORE collapsing into <MTA/> center
        window.scrollTo(0, 0);
        computeHeroThrowOrigins();
        document.body.classList.add('is-intro', 'is-locked');

        let introStarted = false;
        let pageLoaded = document.readyState === 'complete';
        let fontsReady = !document.fonts;
        const startTs = performance.now();
        const MIN_HOLD_MS = 650;
        const MAX_WAIT_MS = 4000;

        if (!pageLoaded) {
            window.addEventListener('load', () => { pageLoaded = true; }, { once: true });
        }
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => { fontsReady = true; });
        }

        const triggerBurst = () => {
            if (introStarted) return;
            introStarted = true;
            preloader.classList.add('is-burst');
            if (portrait3d && typeof portrait3d.startIntro === 'function') {
                portrait3d.startIntro(() => finishIntro());
            } else {
                setTimeout(finishIntro, 900);
            }
            setTimeout(() => {
                document.body.classList.remove('is-intro');
            }, 90);
            setTimeout(() => {
                preloader.classList.add('is-done');
            }, 520);
        };

        const checkReady = () => {
            if (introStarted) return;
            const elapsed = performance.now() - startTs;
            const portraitReady = !portrait3d || Boolean(portrait3d.positions);
            if ((elapsed >= MIN_HOLD_MS && pageLoaded && fontsReady && portraitReady) || elapsed >= MAX_WAIT_MS) {
                triggerBurst();
            } else {
                setTimeout(checkReady, 80);
            }
        };

        requestAnimationFrame(() => {
            setTimeout(() => {
                preloader.classList.add('is-charge');
            }, 40);
            setTimeout(checkReady, MIN_HOLD_MS);
        });

        // Hard safety unlock so visitor is never trapped on stalled connections
        setTimeout(finishIntro, MAX_WAIT_MS + 1800);
    }

    /* ----------------------------------------
       2. SUBTLE STAGGERED LETTER-FLIP HOVER
       ---------------------------------------- */
    if (!prefersReducedMotion && canHover) {
        document.querySelectorAll('[data-flip]').forEach((el) => {
            const text = el.textContent.trim();
            if (!text) return;
            el.setAttribute('aria-label', text);
            el.textContent = '';

            const wrap = document.createElement('span');
            wrap.className = 'flip-text';
            wrap.setAttribute('aria-hidden', 'true');

            Array.from(text).forEach((ch, i) => {
                const slot = document.createElement('span');
                slot.className = 'flip-letter';
                const inner = document.createElement('span');
                inner.className = 'flip-inner';
                inner.style.setProperty('--d', Math.min(i * 18, 260) + 'ms');

                const a = document.createElement('span');
                a.textContent = ch === ' ' ? '\u00A0' : ch;
                const b = document.createElement('span');
                b.textContent = ch === ' ' ? '\u00A0' : ch;
                inner.append(a, b);
                slot.appendChild(inner);
                wrap.appendChild(slot);
            });
            el.appendChild(wrap);
        });
    }

    /* ----------------------------------------
       3. SCROLL PROGRESS, HEADER, SLIDING PILL
          & PORTRAIT DISPERSION
       ---------------------------------------- */
    const progressBar = document.getElementById('progressBar');
    const siteHeader = document.getElementById('siteHeader');
    const atmoBeams = document.querySelector('.atmo-beams');
    const heroSection = document.getElementById('home');
    const heroInner = document.getElementById('heroInner');
    const heroPortrait = document.getElementById('heroPortrait');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const navLinkMap = new Map(navLinks.map((l) => [l.dataset.nav, l]));
    const navIndicator = document.getElementById('navIndicator');
    const navCenter = document.getElementById('navCenter');
    const sections = ['about', 'work', 'stack', 'credentials', 'contact']
        .map((id) => document.getElementById(id))
        .filter(Boolean);

    let activeNavId = '';

    function updateNavIndicator() {
        if (!navIndicator || !navCenter) return;
        const link = navLinkMap.get(activeNavId);
        if (!link) {
            navIndicator.style.opacity = '0';
            return;
        }
        const pr = navCenter.getBoundingClientRect();
        const lr = link.getBoundingClientRect();
        navIndicator.style.width = lr.width + 'px';
        navIndicator.style.transform = 'translate3d(' + (lr.left - pr.left).toFixed(1) + 'px, 0, 0)';
        navIndicator.style.opacity = '1';
    }

    function setActiveNav(id) {
        if (id === activeNavId) return;
        const prev = navLinkMap.get(activeNavId);
        if (prev) prev.classList.remove('is-active');
        activeNavId = id;
        const next = navLinkMap.get(id);
        if (next) next.classList.add('is-active');
        updateNavIndicator();
    }

    let rafPending = false;
    function onScrollFrame() {
        rafPending = false;
        const y = window.scrollY;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

        const scrollFrac = clamp(y / maxScroll, 0, 1);
        const isDesktop = window.innerWidth > 960;
        if (atmoBeams && isDesktop) {
            atmoBeams.style.setProperty('--scroll-p', scrollFrac.toFixed(4));
        }
        if (progressBar) {
            progressBar.style.transform = 'scaleX(' + scrollFrac.toFixed(4) + ')';
        }
        if (siteHeader) {
            siteHeader.classList.toggle('is-scrolled', y > 36);
        }

        if (heroSection) {
            const h = Math.max(480, heroSection.offsetHeight);
            const p = clamp(y / (h * 0.92), 0, 1);

            if (portrait3d) {
                portrait3d.setScrollProgress((prefersReducedMotion || !isDesktop) ? 0 : p);
            }
            if (!prefersReducedMotion && isDesktop) {
                if (heroInner) {
                    heroInner.style.transform = 'translate3d(0, ' + (p * -46).toFixed(1) + 'px, 0)';
                    heroInner.style.opacity = clamp(1 - p * 1.15, 0, 1).toFixed(3);
                }
                if (heroPortrait) {
                    heroPortrait.style.transform = 'translate3d(0, ' + (p * 28).toFixed(1) + 'px, 0)';
                }
            } else {
                if (heroInner) {
                    heroInner.style.transform = '';
                    heroInner.style.opacity = '';
                }
                if (heroPortrait) heroPortrait.style.transform = '';
            }
        }

        const probe = y + Math.min(260, window.innerHeight * 0.34);
        let current = '';
        for (let i = 0; i < sections.length; i++) {
            if (probe >= sections[i].offsetTop) current = sections[i].id;
        }
        if (y + window.innerHeight >= document.documentElement.scrollHeight - 24) {
            current = 'contact';
        }
        setActiveNav(current);
    }

    const requestScroll = () => {
        if (!rafPending) {
            rafPending = true;
            requestAnimationFrame(onScrollFrame);
        }
    };

    window.addEventListener('scroll', requestScroll, { passive: true });
    window.addEventListener('resize', () => {
        requestScroll();
        updateNavIndicator();
        if (window.innerWidth > 1199) closeMobileNav();
    });
    onScrollFrame();

    /* ----------------------------------------
       4. MOBILE NAVIGATION & SMOOTH ANCHORS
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

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
        a.addEventListener('click', (e) => {
            const href = a.getAttribute('href');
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
       5. REVEALS & METRIC COUNTERS
       ---------------------------------------- */
    const reveals = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -32px 0px' });
        reveals.forEach((el) => io.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add('is-visible'));
    }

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
                const duration = 1150;

                const tick = (now) => {
                    const t = clamp((now - start) / duration, 0, 1);
                    const eased = 1 - Math.pow(1 - t, 3);
                    const val = target * eased;
                    el.textContent = (decimals > 0 ? val.toFixed(decimals) : Math.floor(val)) + suffix;
                    if (t < 1) requestAnimationFrame(tick);
                    else el.textContent = (decimals > 0 ? target.toFixed(decimals) : target) + suffix;
                };
                requestAnimationFrame(tick);
            });
        }, { threshold: 0.35 });
        counters.forEach((el) => cio.observe(el));
    }

    /* ----------------------------------------
       7. SLIDE-OVER CASE STUDY DRAWER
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
    if (drawerPanel) drawerPanel.inert = true;

    function renderDrawer(key) {
        const data = projectsBundle.items[key];
        if (!data) return;
        currentProjectKey = key;

        drawerCategory.textContent = data.category;
        drawerDate.textContent = data.date;
        drawerTitle.textContent = data.title;
        drawerSummary.textContent = data.summary;

        const isSafeHttpsUrl = (url) => typeof url === 'string' && url.startsWith('https://');

        const statsFrag = document.createDocumentFragment();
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
            statsFrag.appendChild(box);
        });
        drawerStats.replaceChildren(statsFrag);

        const hlFrag = document.createDocumentFragment();
        (data.highlights || []).forEach((h) => {
            const li = document.createElement('li');
            li.textContent = h;
            hlFrag.appendChild(li);
        });
        drawerHighlights.replaceChildren(hlFrag);

        const techFrag = document.createDocumentFragment();
        (data.tech || []).forEach((t) => {
            const tag = document.createElement('span');
            tag.className = 'tag';
            tag.textContent = t;
            techFrag.appendChild(tag);
        });
        drawerTech.replaceChildren(techFrag);

        const linksFrag = document.createDocumentFragment();
        if (isSafeHttpsUrl(data.github)) {
            const gh = document.createElement('a');
            gh.href = data.github;
            gh.target = '_blank';
            gh.rel = 'noopener noreferrer';
            gh.className = 'btn btn-secondary';
            gh.innerHTML = '<span>View on GitHub</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7M7 7h10v10"/></svg>';
            linksFrag.appendChild(gh);
        }
        if (isSafeHttpsUrl(data.live)) {
            const live = document.createElement('a');
            live.href = data.live;
            live.target = '_blank';
            live.rel = 'noopener noreferrer';
            live.className = 'btn btn-cream';
            live.innerHTML = '<span>Open Live Demo</span><svg class="arrow-diag" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M7 17L17 7M7 7h10v10"/></svg>';
            linksFrag.appendChild(live);
        }
        if (data.privateNote) {
            const p = document.createElement('p');
            p.className = 'drawer-note';
            p.textContent = data.privateNote;
            linksFrag.appendChild(p);
        }
        drawerLinks.replaceChildren(linksFrag);

        if (drawerScroll) drawerScroll.scrollTop = 0;
    }

    function openDrawer(key) {
        if (!drawerPanel || !drawerBackdrop || !projectsBundle.items[key]) return;
        lastFocused = document.activeElement;
        renderDrawer(key);
        drawerPanel.inert = false;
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
        drawerPanel.inert = true;
        document.body.classList.remove('is-locked');
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }

    function stepProject(delta) {
        const order = projectsBundle.order;
        if (!order.length || !currentProjectKey) return;
        renderDrawer(order[(order.indexOf(currentProjectKey) + delta + order.length) % order.length]);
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
       8. LOCAL BLOCK LIGHTING & MAGNETIC CTAs
       Cursor grazing light strictly inside blocks
       (no global page-wide cursor spotlight).
       ---------------------------------------- */
    if (canHover && !prefersReducedMotion) {
        document.querySelectorAll('.work-card, .stat-cell, .cp-stat-box, .award-tile, .edu-item, .contact-card').forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
                card.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
            }, { passive: true });
        });

        document.querySelectorAll('[data-magnetic]').forEach((btn) => {
            btn.addEventListener('pointermove', (e) => {
                const r = btn.getBoundingClientRect();
                const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.14;
                const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.18;
                btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
            });
            btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
        });
    }

    /* ----------------------------------------
       9. CONTACT FORM (/api/contact + mailto fallback)
       ---------------------------------------- */
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        const submitBtn = contactForm.querySelector('.contact-submit');
        const submitLabel = submitBtn.querySelector('span');
        const statusEl = document.getElementById('formStatus');
        const RECIPIENT = 'mdtariqbist@gmail.com';
        const ENDPOINT = '/api/contact';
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

            const orig = submitLabel.textContent;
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
                        _honey: honey ? honey.value : ''
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.ok) {
                    throw new Error(data.error || 'Endpoint unavailable');
                }
                submitLabel.textContent = 'Sent!';
                setStatus('Thanks — your message was sent successfully.', 'is-success');
                contactForm.reset();
            } catch (err) {
                const subject = encodeURIComponent('Portfolio Contact from ' + name);
                const body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\nMessage:\n' + message);
                window.location.href = 'mailto:' + RECIPIENT + '?subject=' + subject + '&body=' + body;
                submitLabel.textContent = 'Opening Email';
                setStatus('Opening your email app to message ' + RECIPIENT + ' directly.', '');
            } finally {
                submitBtn.disabled = false;
                setTimeout(() => { submitLabel.textContent = originalOr(orig); }, 3200);
            }
        });

        function originalOr(v) { return v || 'Send Message'; }
    }

    /* ----------------------------------------
       10. CLICK-TO-COPY TOAST & PHOTO FALLBACK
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
            if (navigator.clipboard && window.isSecureContext) {
                try {
                    await navigator.clipboard.writeText(val);
                    showToast('Copied: ' + val);
                    return;
                } catch (err) {
                    // Fall through to textarea copy fallback
                }
            }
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
        });
    });
})();

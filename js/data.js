/* ============================================
   PORTFOLIO DATA — Verified Info Only
   MD Tarique Ahamad
   ============================================ */

window.PORTFOLIO_PROJECTS = {
    order: ['synopse', 'wedding', 'omnibin'],
    items: {
        synopse: {
            category: 'AI Agent · CLI',
            date: 'Dec 2026',
            org: 'Open Source CLI',
            role: 'Creator & Engineer',
            shortDesc: 'Multi-turn terminal AI agent built in Python with the OpenAI SDK — featuring real-time token streaming and resilient chained tool execution.',
            title: 'Synopse — CLI Conversational AI Agent',
            summary: 'A multi-turn terminal AI assistant built in Python with the OpenAI SDK. Configurable for any OpenAI-compatible endpoint via environment variables, engineered for real-time streaming and reliable chained tool execution.',
            stats: [
                { value: '10 Rounds', label: 'Safety Cap' },
                { value: '3 Tools', label: 'Live Integrations' },
                { value: 'Env-Based', label: 'Any OAI Endpoint' }
            ],
            highlights: [
                'Implemented real-time token streaming with incremental delta assembly for both assistant text and fragmented tool-call payloads.',
                'Built an iterative function-calling loop with JSON Schema tool definitions and a 10-round safety cap for chained tool execution with graceful fallback.',
                'Integrated live tools for DuckDuckGo web search (DDGS), city weather via the wttr.in REST API (with timeouts and HTTP error handling), and local date/time.',
                'Designed dictionary-based tool dispatching with JSON argument parsing, structured error handling, and toggleable debug logging.'
            ],
            tech: ['Python', 'OpenAI SDK', 'REST APIs', 'JSON Schema', 'DuckDuckGo Search (DDGS)', 'python-dotenv'],
            github: 'https://github.com/mdtariqueahamad/synopse',
            live: null,
            privateNote: null
        },
        wedding: {
            category: 'Full-Stack · 3D Web',
            date: 'Private Production',
            org: '200+ Invited Guests',
            role: 'Full-Stack Developer',
            shortDesc: 'Passwordless, personalized 3D event invitation platform built for 200+ guests with bilingual EN → UR rendering and 2FA admin workflows.',
            title: 'Wedding Invitation Platform',
            summary: 'A private, personalized 3D event invitation website built for 200+ invited guests — focused on seamless passwordless privacy, reliable multi-device WebGL performance, bilingual presentation, and 2FA-protected admin workflows.',
            stats: [
                { value: '200+', label: 'Invited Guests' },
                { value: '6-Digit', label: '2FA Admin Auth' },
                { value: 'EN → UR', label: 'Bilingual Names' }
            ],
            highlights: [
                'Solved invite privacy with per-guest access, issuing each of the 200+ guests a unique code tied to their invitation and backed by database validation.',
                'Designed a URL-based access flow that maps unique invite links to secure sessions and redirects to a masked URL — eliminating passwords while protecting guest data.',
                'Optimized the Three.js 3D experience with device capability detection, capped pixel ratio, reduced-motion support, and graceful WebGL fallbacks across devices.',
                'Implemented a secure admin workflow protected by a 6-digit authenticator code (2FA).',
                'Added custom WhatsApp and Instagram link previews plus automatic English-to-Urdu name translation for bilingual guest support.'
            ],
            tech: ['React', 'Three.js', 'Tailwind CSS', 'MongoDB', 'Vercel'],
            github: null,
            live: null,
            privateNote: 'Private production app for 200+ invited guests. Architecture walkthrough available on request.'
        },
        omnibin: {
            category: 'IoT · Hackathon Winner',
            date: 'May 2026',
            org: 'BGI Hackathon 2026',
            role: 'Team Lead (5 Members)',
            shortDesc: 'End-to-end IoT waste monitoring and AI route-optimization platform that placed 2nd out of 600+ teams and 2,800+ participants.',
            title: 'OmniBin — Smart Waste Management',
            summary: 'Led a 5-member team at BGI Hackathon 2026 to build an end-to-end IoT waste monitoring and optimization platform — winning 2nd Place out of 600+ teams and 2,800+ participants.',
            stats: [
                { value: '2nd / 600+', label: 'BGI Hackathon' },
                { value: '5 Devs', label: 'Team Led' },
                { value: '2,800+', label: 'Participants' }
            ],
            highlights: [
                'Built an end-to-end IoT waste management system connecting ESP32 sensor nodes with a FastAPI backend and a live Google Maps dashboard.',
                'Implemented AI-based waste classification and dynamic route optimization for smarter collection scheduling.',
                'Engineered RESTful APIs with MongoDB integration for real-time monitoring and threshold-based overflow alerts.',
                'Designed a responsive web dashboard featuring live fill-level visualization and predictive overflow analytics.'
            ],
            tech: ['Python', 'FastAPI', 'ESP32', 'MongoDB', 'JavaScript', 'Google Maps API'],
            github: 'https://github.com/mdtariqueahamad/omnibintest',
            live: 'https://omnibin.vercel.app/',
            privateNote: null
        }
    }
};

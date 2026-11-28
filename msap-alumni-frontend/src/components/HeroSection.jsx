import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import homeImage from '../assets/homepage.png';
import reunionImage from '../assets/News/1st Reunion Meet — Manipur University, 2025.png';
import agbmImage from '../assets/News/Annual Body Meeting.jpeg';
import treeImage from '../assets/News/Tree Plantation Drive 1.1 — Taobungkhok.jpg';
import newYearImage from '../assets/News/new year.jpeg';

const STATS = [
  { value: '50+', label: 'Years of legacy' },
  { value: '2,000+', label: 'Alumni connected' },
  { value: 'Pune + global', label: 'Chapter network' },
];

const FEATURED_HERO_SLIDES = [
  {
    image: homeImage,
    caption: 'The 50th Golden Jubilee reunion, Symbiosis Ishanya Auditorium, Pune.',
    year: '2024',
    tag: 'Golden Jubilee',
  },
  {
    image: reunionImage,
    caption: 'Historic 1st Reunion of MSAP Alumni at Manipur University Centenary Hall.',
    year: '2025',
    tag: '1st State Reunion',
  },
  {
    image: agbmImage,
    caption: '1st Annual General Body Meeting and Executive Council election.',
    year: '2026',
    tag: 'General Body',
  },
  {
    image: treeImage,
    caption: 'Tree Plantation Drive campaign launch across seven locations in Manipur.',
    year: '2026',
    tag: 'Community Drive',
  },
  {
    image: newYearImage,
    caption: 'Annual New Year Alumni Get-Together celebration with Pune alumni families.',
    year: '2026',
    tag: 'New Year Meet',
  },
];

export default function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % FEATURED_HERO_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + FEATURED_HERO_SLIDES.length) % FEATURED_HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide]);

  const activeSlide = FEATURED_HERO_SLIDES[currentSlide];

  return (
    <section className="bg-page">
      <div className="max-w-[90rem] mx-auto px-5 pt-8 pb-14 md:pt-12 md:pb-20">
        {/* Top institutional eyebrow bar spanning full content width */}
        <div className="flex items-baseline justify-between gap-4 border-t border-main pt-4 mb-8 md:mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-lavender">
            Association of MSAP Alumni, Manipur
          </p>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted shrink-0">
            Est. 2024
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Editorial copy */}
          <div className="lg:col-span-6 animate-heroIn">
            <h1 className="display-xl text-[clamp(2.15rem,3.8vw,3.4rem)] mb-6">
              For fifty years, Manipuri students came to Pune to build their futures.
              <span className="block text-lavender italic font-semibold mt-2.5">
                This is where we stay connected.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-stone leading-relaxed mb-8 max-w-xl">
              The Association of MSAP Alumni, Manipur unites generations of Manipuris who lived,
              learned, and grew in Pune — building on a student community first formed in 1973.
              Register to reconnect with your batchmates and mentors.
            </p>

            <div className="flex flex-wrap items-center gap-6">
              <Link
                to="/register"
                className="btn-hover bg-lavender hover:bg-lavender-dark text-white text-base font-bold px-7 py-3.5 rounded-sm transition-colors"
              >
                Register for verification
              </Link>
              <Link
                to="/membership"
                className="text-link link-underline text-base font-semibold"
              >
                Membership &amp; Perks
                <span className="arrow" aria-hidden="true">→</span>
              </Link>
            </div>

            {/* Typographic stats — rules, not cards */}
            <dl className="mt-10 pt-7 border-t border-main grid grid-cols-3 gap-6 sm:gap-8 max-w-xl">
              {STATS.map((stat) => (
                <div key={stat.label} className="border-l border-main pl-4 sm:pl-5 first:border-0 first:pl-0">
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-display text-2xl sm:text-3xl font-bold text-ink">{stat.value}</dd>
                  <dd className="text-xs text-muted font-semibold uppercase tracking-wider mt-1.5">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Interactive Featured Image Carousel Showcase */}
          <div
            className="lg:col-span-6 animate-heroInDelay"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="relative group touch-pan-y">
              <figure className="media-frame">
                <div className="aspect-[4/3] bg-section-alt overflow-hidden relative">
                  {FEATURED_HERO_SLIDES.map((slide, idx) => (
                    <img
                      key={idx}
                      src={slide.image}
                      alt={slide.caption}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${
                        idx === currentSlide ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'
                      }`}
                    />
                  ))}

                  {/* Subtle Tag & Slide Counter */}
                  <div className="absolute top-3.5 left-3.5 z-20">
                    <span className="px-2.5 py-1 rounded-xs bg-ink/80 text-[#FAF8F4] text-[11px] font-bold uppercase tracking-wider border border-white/15">
                      {activeSlide.tag}
                    </span>
                  </div>

                  <div className="absolute top-3.5 right-3.5 z-20 px-2.5 py-1 rounded-xs bg-ink/80 text-[#FAF8F4] text-[11px] font-mono font-semibold border border-white/15">
                    {currentSlide + 1} / {FEATURED_HERO_SLIDES.length}
                  </div>

                  {/* Previous / Next Controls */}
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); prevSlide(); }}
                    className="btn-hover absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-xs bg-ink/75 hover:bg-ink text-white flex items-center justify-center transition-opacity opacity-85 group-hover:opacity-100 cursor-pointer border border-white/15"
                    aria-label="Previous featured memory"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); nextSlide(); }}
                    className="btn-hover absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-xs bg-ink/75 hover:bg-ink text-white flex items-center justify-center transition-opacity opacity-85 group-hover:opacity-100 cursor-pointer border border-white/15"
                    aria-label="Next featured memory"
                  >
                    ›
                  </button>

                  {/* Bottom Indicator Bars */}
                  <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center items-center gap-2">
                    {FEATURED_HERO_SLIDES.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCurrentSlide(i)}
                        className={`h-1 rounded-xs transition-[width,background-color] duration-200 cursor-pointer ${
                          i === currentSlide ? 'w-7 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
                        }`}
                        aria-label={`Jump to slide ${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </figure>

              <figcaption className="flex items-baseline justify-between gap-4 mt-3 text-sm text-muted">
                <span className="font-medium text-stone/90">{activeSlide.caption}</span>
                <span className="shrink-0 uppercase tracking-widest font-bold text-lavender bg-lavender/10 px-2.5 py-0.5 rounded-xs text-xs">
                  {activeSlide.year}
                </span>
              </figcaption>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
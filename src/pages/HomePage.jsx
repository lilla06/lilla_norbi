import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import heroMonogram from '../assets/ln-monogram-only.svg'
import heroPoster from '../assets/fcaa2d02-5523-4e23-b660-656f0c8e0eea.jpg'
import infoPhoto from '../assets/d336ad11-89cc-48ea-b1f0-0b53cef877b8.jpg'
import storyMet from '../assets/3474ed38-0961-44d5-89f0-27b60ba81180.jpg'
import storyTravel from '../assets/dec6824b-8d3d-4294-966c-b8c0e519e7c5.jpg'
import storyProposal from '../assets/59be6e4a-8845-44a3-9c36-749da124c984.jpg'
import storyBigDay from '../assets/a365840d-f406-4cee-bbd8-b20b75672936.jpg'
import galleryBacklit from '../assets/f8465e2b-cc8c-4ece-ba30-7f6d97183f94.jpg'
import galleryPortrait from '../assets/019f4b71-54ab-4770-b9ec-eb99c7b02036.jpg'
import galleryCheekKiss from '../assets/d982c42b-696c-494e-8b03-02186cdeb177.jpg'
import galleryDip from '../assets/d61d070b-3781-4ea9-9949-c9b50272db20.jpg'
import galleryRing from '../assets/c7e247fc-cbb7-40a4-b78c-c583eb73b609.jpg'
import galleryHands from '../assets/61da3cf8-c618-49c7-bcf5-f21c77e268ec.jpg'
import galleryHighFive from '../assets/2c30ff7d-604d-40cb-ad01-e8141e1c4f31.jpg'
import gallerySitting from '../assets/2bd4f1fd-b6e8-4b93-b8f9-fb9f1c688ccb.jpg'

// A Supabase Storage-ra feltöltött álló (Instagram) save-the-date videó
// nyilvános URL-je. Amíg üres, a hero a poszter fotót mutatja.
const heroVideoSrc =
  'https://aqlhjwejodudvfuhmcmi.supabase.co/storage/v1/object/public/wedding_media/save%20the%20date3_compressed2.mp4'

// Budapest 2027. júniusában CEST (+02:00), ezért a célidőt fix budapesti eltolással adjuk meg.
const WEDDING_DATE = new Date('2027-06-05T15:00:00+02:00')

const quickActions = [
  { label: 'Visszajelzés', description: 'RSVP a nagy napra', to: '/rsvp', type: 'route' },
  { label: 'Menetrend', description: 'A nap programja', href: '#schedule', type: 'anchor' },
  { label: 'Fontos infók', description: 'Helyszín és tudnivalók', href: '#important-info', type: 'anchor' },
  { label: 'Dress code', description: 'Az esküvő stílusa', href: '#dress-code', type: 'anchor' },
]

const storyMilestones = [
  {
    year: '2023',
    title: 'Ahol minden kezdődött',
    text: '2023 őszén egy salsa órán találkoztunk. Akkor még nem tudtuk, hogy a ritmus, amire együtt lépünk, egész életünkre kísérni fog minket.',
    image: storyBigDay,
    imageAlt: 'Lilla és Norbi táncolva a tóparton',
  },
  {
    year: '2024',
    title: 'Az első randi',
    text: '2024 őszén végre megtörtént: harmadszorra hívott el Norbi randizni, és onnantól kezdve egyre világosabbá vált, hogy ez több, mint egy jó esté.',
    image: storyMet,
    imageAlt: 'Lilla és Norbi egymást átölelve',
  },
  {
    year: '2025',
    title: 'Együtt, minden nap',
    text: '2025 elején összeköltöztünk, és hamarosan a közös kalandok is elkezdődtek: síeltünk Franciaországban, jártunk Mallorcán és a Dominikai Köztársaságban, Egyiptomban pedig együtt búvárkodtunk.',
    image: storyTravel,
    imageAlt: 'Lilla és Norbi egymás szemébe nézve',
  },
  {
    year: '2026',
    title: 'Az igen',
    text: '2026 márciusában a Fülöpszigeteken eljegyeztük egymást. Egy nap, egy hely, egy ígéret — és egy élet, amit már közösen építünk tovább.',
    image: storyProposal,
    imageAlt: 'Norbi megcsókolja Lilla kezét, látszik az eljegyzési gyűrű',
  },
  {
    year: '2027',
    title: 'A nagy nap',
    text: 'Most pedig jön a következő fejezet: összeházasodunk, és szeretnénk, ha ti is velünk lennétek, amikor kimondjuk a boldogító igent.',
    image: storyMet,
    imageAlt: 'Lilla és Norbi egymást átölelve',
  },
]

// Éjfél utáni időpontokat (06:00 előtt) a nap végére soroljuk, hogy a
// menetrend valós idősorrendben jelenjen meg.
function scheduleMinutes(time) {
  const [hours, minutes] = (time || '').split(':').map(Number)
  const total = (hours || 0) * 60 + (minutes || 0)

  return total < 360 ? total + 1440 : total
}

function getChurchDirectionsUrl() {
  const destination = '2024 Kisoroszi, Széchenyi út 41, Hungary'

  const platform = navigator.platform || navigator.userAgent || ''
  const isAppleDevice = /Mac|iPhone|iPad|iPod/i.test(platform)

  if (isAppleDevice) {
    return `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}&dirflg=d`
  }

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving`
}

const infoCards = [
  {
    title: 'Érkezés',
    text: '2027. június 5-én, 15:00 kor veszi kezdetét a templomi szertartás. Kérünk titeket hogy legkésőbb 14:45-re érkezzetek a helyszínre. A templomi szertartás után a násznép a Kisoroszi Magyar Golf Clubba megy kocsival, ahol a polgári szertartást és a lakodalmat tartjuk.',
  },
  {
    title: 'Helyszín',
    text: 'A templom címe: 2024 Kisoroszi, Szentolvasó Királynéja templom, Széchenyi út 41. \n A polgári szertartás és a lakodalom helyszíne: Kisoroszi Magyar Golf Club, 2024 Kisoroszi, Kossuth utca 73.',
    directions: true,
  },
  {
    title: 'Szállás',
    text: 'A násznép egy részének tudunk szállást biztosítani a helyszínen, valamint a faluban. Kérjük, jelezzétek szállásigényeteket a visszajelzésnél. A szállásigényeket a jelentkezés sorrendjében tudjuk biztosítani. Késöbb jelentkezünk itt a szobabeosztással. A szobákat már szombat reggeltől át tudjátok venni.',
  },
  {
    title: 'Parkolás',
    text: 'A faluban megszálló vendégeket arra kérnénk, hogy a faluban parkoljatok le, így nyugodtan tudtok fogyasztani a bárban. Az éjszakai fuvarrol gondoskodunk. Többi vendégünknek a helyszínen lesz lehetőség parkolni. Kérjük, hogy a templomi szertartás után segítsetek a faluban megszálló vendégeknek eljutni a helyszínre. Előre is nagyon köszönjük!',
  },
  {
    title: 'Nászajándék',
    text: 'A legnagyobb ajándék számunkra, hogy velünk ünnepeltek. Ha mégis meglepnétek minket, álmaink nászútjának megvalósításához a legtöbb segítséget a borítékos támogatás jelenti. Szívből köszönjük az összes kalandot, amit nektek hála átélhetünk!.',
  },
]

const dressCodeSwatches = [
  { name: 'Erdőzöld', color: '#2d4726' },
  { name: 'Mohaárnyalat', color: '#50693d' },
  { name: 'Meleg barna', color: '#6a4a1c' },
  { name: 'Homokbézs', color: '#d7c8a7' },
  { name: 'Óarany', color: '#a77c20' },
]

const galleryImages = [
  { src: galleryBacklit, alt: 'Lilla és Norbi naplementében a tónál' },
  { src: galleryPortrait, alt: 'Lilla és Norbi közös portré' },
  { src: galleryCheekKiss, alt: 'Norbi arcon csókolja Lillát' },
  { src: galleryDip, alt: 'Lilla és Norbi játékos pillanata' },
  { src: galleryRing, alt: 'Az eljegyzési gyűrű közeli képe' },
  { src: galleryHands, alt: 'Lilla és Norbi kézen fogva a tónál' },
  { src: galleryHighFive, alt: 'Lilla és Norbi a fűz alatt a tóparton' },
  { src: gallerySitting, alt: 'Lilla és Norbi egy fa alatt ülve' },
]

function pad(value) {
  return String(value).padStart(2, '0')
}

function getTimeLeft(target) {
  const diff = target.getTime() - Date.now()

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true }
  }

  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
    isPast: false,
  }
}

function Countdown() {
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(WEDDING_DATE))

  useEffect(() => {
    const intervalId = setInterval(() => {
      setTimeLeft(getTimeLeft(WEDDING_DATE))
    }, 1000)

    return () => clearInterval(intervalId)
  }, [])

  if (timeLeft.isPast) {
    return <p className="countdown-past">Végre elérkezett a nagy nap!</p>
  }

  const items = [
    { value: timeLeft.days, label: 'Nap' },
    { value: pad(timeLeft.hours), label: 'Óra' },
    { value: pad(timeLeft.minutes), label: 'Perc' },
    { value: pad(timeLeft.seconds), label: 'Másodperc' },
  ]

  return (
    <div className="countdown" aria-label="Visszaszámlálás az esküvőig">
      {items.map((item) => (
        <div className="countdown-item" key={item.label}>
          <span className="countdown-value">{item.value}</span>
          <span className="countdown-label">{item.label}</span>
        </div>
      ))}
    </div>
  )
}

function useScrollReveal() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll('.reveal'))

    if (elements.length === 0) {
      return undefined
    }

    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      elements.forEach((element) => element.classList.add('is-visible'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )

    elements.forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [])
}

export default function HomePage() {
  useScrollReveal()
  const [scheduleItems, setScheduleItems] = useState([])
  const [isSchedulePublished, setIsSchedulePublished] = useState(false)
  const [isVideoMuted, setIsVideoMuted] = useState(true)
  const [isVideoPaused, setIsVideoPaused] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const heroVideoRef = useRef(null)

  useEffect(() => {
    if (lightboxIndex === null) {
      return undefined
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setLightboxIndex(null)
      } else if (event.key === 'ArrowLeft') {
        setLightboxIndex((current) =>
          current === null ? null : (current - 1 + galleryImages.length) % galleryImages.length,
        )
      } else if (event.key === 'ArrowRight') {
        setLightboxIndex((current) =>
          current === null ? null : (current + 1) % galleryImages.length,
        )
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxIndex])

  function playVideo() {
    const video = heroVideoRef.current

    if (!video) {
      return
    }

    const playResult = video.play()

    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {})
    }
  }

  // A React nem mindig állítja be a `muted` attribútumot a DOM-on, ezért
  // ref-en keresztül biztosítjuk, majd elindítjuk a lejátszást. Enélkül a
  // mobil böngészők „nem némítottnak” látják a videót és blokkolják az autoplayt.
  // Emellett figyeljük a lejátszás állapotát, és ha megáll, megjelenítjük a
  // lejátszás gombot; láthatóvá váláskor pedig megpróbáljuk újraindítani.
  useEffect(() => {
    const video = heroVideoRef.current

    if (!video) {
      return
    }

    video.muted = true
    video.defaultMuted = true

    function tryPlay() {
      const playResult = video.play()

      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => {})
      }
    }

    function handlePlaying() {
      setIsVideoPaused(false)
    }

    function handlePause() {
      setIsVideoPaused(true)
    }

    function handleEnded() {
      tryPlay()
    }

    function handleVisibility() {
      if (document.visibilityState === 'visible' && video.paused) {
        tryPlay()
      }
    }

    video.addEventListener('play', handlePlaying)
    video.addEventListener('playing', handlePlaying)
    video.addEventListener('pause', handlePause)
    video.addEventListener('ended', handleEnded)
    document.addEventListener('visibilitychange', handleVisibility)

    tryPlay()

    return () => {
      video.removeEventListener('play', handlePlaying)
      video.removeEventListener('playing', handlePlaying)
      video.removeEventListener('pause', handlePause)
      video.removeEventListener('ended', handleEnded)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  function toggleVideoSound() {
    const video = heroVideoRef.current

    if (!video) {
      return
    }

    const nextMuted = !video.muted

    video.muted = nextMuted
    setIsVideoMuted(nextMuted)

    // Némítás feloldásakor a böngésző megkövetelheti az újraindítást,
    // ezért biztosítjuk, hogy fut a lejátszás.
    if (!nextMuted) {
      const playResult = video.play()

      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => {})
      }
    }
  }

  useEffect(() => {
    let isActive = true

    async function loadPublicSchedule() {
      const [scheduleResult, settingsResult] = await Promise.all([
        supabase
          .from('schedule_items')
          .select('event_time, title, is_public')
          .eq('is_public', true),
        supabase
          .from('site_settings')
          .select('schedule_published')
          .eq('id', 1)
          .maybeSingle(),
      ])

      if (!isActive) {
        return
      }

      setIsSchedulePublished(settingsResult.data?.schedule_published ?? false)

      const { data, error } = scheduleResult

      if (error || !data) {
        return
      }

      const items = data
        .map((item) => ({
          time: (item.event_time || '').slice(0, 5),
          title: item.title,
        }))
        .sort((a, b) => scheduleMinutes(a.time) - scheduleMinutes(b.time))

      setScheduleItems(items)
    }

    loadPublicSchedule()

    return () => {
      isActive = false
    }
  }, [])

  const showSchedule = isSchedulePublished && scheduleItems.length > 0

  function openLightbox(index) {
    setLightboxIndex(index)
  }

  function showPreviousLightboxImage() {
    setLightboxIndex((current) =>
      current === null ? null : (current - 1 + galleryImages.length) % galleryImages.length,
    )
  }

  function showNextLightboxImage() {
    setLightboxIndex((current) =>
      current === null ? null : (current + 1) % galleryImages.length,
    )
  }

  return (
    <main>
      <section id="hero" className="hero">
        <div className="hero-inner">
          <div className="hero-media">
            <div className="hero-frame">
              {heroVideoSrc ? (
                <>
                  <video
                    ref={heroVideoRef}
                    className="hero-video"
                    autoPlay
                    muted
                    loop
                    playsInline
                    poster={heroPoster}
                  >
                    <source src={heroVideoSrc} type="video/mp4" />
                  </video>
                  <div className="hero-caption" aria-hidden="true">
                    <span className="hero-caption-eyebrow">Összeházasodunk</span>
                    <span className="hero-caption-title">Lilla &amp; Norbi</span>
                    <span className="hero-caption-date">2027. június 5.</span>
                  </div>
                  <button
                    type="button"
                    className={`hero-sound-toggle ${isVideoMuted ? 'is-muted' : ''}`}
                    onClick={toggleVideoSound}
                    aria-pressed={!isVideoMuted}
                    aria-label={isVideoMuted ? 'Hang bekapcsolása' : 'Hang némítása'}
                  >
                    <span className="hero-sound-icon" aria-hidden="true">
                      {isVideoMuted ? (
                        <svg viewBox="0 0 24 24">
                          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                          <path
                            d="M16 9.5l5 5m0-5l-5 5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24">
                          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                          <path
                            d="M16 8.5a4 4 0 010 7M18.5 6a7 7 0 010 12"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </span>
                  </button>
                  {isVideoPaused && (
                    <button
                      type="button"
                      className="hero-play-button"
                      onClick={playVideo}
                      aria-label="Videó lejátszása"
                    >
                      <span className="hero-play-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path d="M8 5.2v13.6L19 12z" fill="currentColor" />
                        </svg>
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <img className="hero-video" src={heroPoster} alt="Lilla és Norbi" />
              )}
            </div>
          </div>

          <div className="hero-panel">
            <img
              className="hero-monogram"
              src={heroMonogram}
              alt="Lilla és Norbi"
            />
            <p className="eyebrow">Összeházasodunk</p>
            <h1>Lilla &amp; Norbi</h1>
            <p className="wedding-date">2027. június 5.</p>
            <Countdown />
            <p className="hero-lead">
              Két ember, egy erdő és egy ígéret. Szeretettel hívunk, hogy velünk
              ünnepeld életünk legszebb napját.
            </p>
            <div className="hero-cta">
              <Link className="btn-primary" to="/rsvp">
                Visszajelzés
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="invitation" className="invitation-section reveal">
        <div className="invitation-card">
          <img
            className="invitation-monogram"
            src={heroMonogram}
            alt="Lilla és Norbi"
          />
          <p className="eyebrow">Meghívó</p>
          <h2>Kedves Családunk, Barátaink!</h2>
          <div className="gold-divider">
            <span>&#10022;</span>
          </div>
          <p>
            Nagy örömmel hívunk meg Benneteket, hogy részesei legyetek miként veszi kezdetét életünk legnagyobb utazása.
            A templomi szertartás 2027. június 5-én 15:00-kor veszi kezdetét, a Kisoroszi Szentolvasó Királynéja templomban. Innen megyünk át a Kisoroszi Magyar Golf Clubba, ahol a polgári szertartást és a lakodalmat tartjuk.
          </p>
          <p>
            Nagyon kérünk Titeket, hogy legkésőbb 2027. április 1-ig jelezzétek az esküvői honlapunkon, hogy számíthatunk-e a jelenlétetekre.
          </p>
          <p>
            Álmaink nászútjának megvalósításához számunkra a legtöbb segítséget a borítékos támogatás jelenti.
            Szívből köszönjük az összes kalandot, amit nektek hála átélhetünk!
          </p>
          <p className="invitation-signature">Szeretettel, Lilla &amp; Norbi</p>
        </div>
      </section>

      <section id="quick-actions" className="content-section quick-actions reveal">
        {quickActions.map((action) =>
          action.type === 'route' ? (
            <Link className="quick-action" to={action.to} key={action.label}>
              <span className="quick-action-title">{action.label}</span>
              <span className="quick-action-text">{action.description}</span>
            </Link>
          ) : (
            <a className="quick-action" href={action.href} key={action.label}>
              <span className="quick-action-title">{action.label}</span>
              <span className="quick-action-text">{action.description}</span>
            </a>
          ),
        )}
      </section>

      <section id="important-info" className="editorial-section important-info-section reveal">
        <div className="section-head">
          <p className="eyebrow">Vendéginformációk</p>
          <h2>Fontos információk</h2>
          <div className="gold-divider">
            <span>&#10022;</span>
          </div>
        </div>
        <div className="info-feature">
          <article className="info-card info-image-card">
            <img src={infoPhoto} alt="Lilla és Norbi ölelkezve a tónál" loading="lazy" />
          </article>
          <div className="info-feature-cards">
            {infoCards.slice(0, 3).map((card) => (
              <article className="info-card" key={card.title}>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
                {card.directions && (
                  <a
                    className="map-directions-button"
                    href={getChurchDirectionsUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Útvonaltervezés térképen
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
        <div className="info-grid">
          {infoCards.slice(3).map((card) => (
            <article className="info-card" key={card.title}>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="schedule" className="content-section schedule-section reveal">
        <div className="section-head">
          <p className="eyebrow">A nap menete</p>
          <h2>Menetrend</h2>
          <div className="gold-divider">
            <span>&#10022;</span>
          </div>
          <p className="section-lead">
            Így alakul majd a nagy nap. A végleges időpontokat a helyszínen és itt
            is megerősítjük.
          </p>
        </div>
        {!showSchedule ? (
          <p className="section-lead">
            Hamarosan jönnek a részletek.
          </p>
        ) : (
          <ol className="schedule-preview">
            {scheduleItems.map((item) => (
              <li key={`${item.time}-${item.title}`}>
                <span className="schedule-time">{item.time}</span>
                <div>
                  <h3>{item.title}</h3>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section id="dress-code" className="content-section dresscode-section reveal">
        <div className="section-head">
          <p className="eyebrow">Hangulat</p>
          <h2>Dress code</h2>
          <div className="gold-divider">
            <span>&#10022;</span>
          </div>
          <p className="section-lead">
            Az esküvő témája az elvarázsolt erdő. Kérünk Titeket, öltözzetek az erdő
            színvilágához: zöldek, barnák, bézs árnyalatok. Kérjük kerüljétek a harsány színeket, pirosat, pinket.
            A szertartás füves területen lesz, így kérjük ehhez megfelelő cipőt válasszatok.
          </p>
        </div>
        <div className="swatch-grid">
          {dressCodeSwatches.map((swatch) => (
            <figure className="swatch" key={swatch.name}>
              <span className="swatch-color" style={{ background: swatch.color }} />
              <figcaption>{swatch.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="story" className="content-section story-section reveal">
        <div className="section-head">
          <p className="eyebrow">A történetünk</p>
          <h2>Az út idáig</h2>
          <div className="gold-divider">
            <span>&#10022;</span>
          </div>
        </div>
        <ol className="story-list">
          {storyMilestones.map((milestone) => (
            <li className="story-item reveal" key={milestone.year}>
              <div className="story-photo">
                <img src={milestone.image} alt={milestone.imageAlt} loading="lazy" />
              </div>
              <div className="story-copy">
                <span className="story-year">{milestone.year}</span>
                <h3>{milestone.title}</h3>
                <p>{milestone.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="gallery" className="content-section gallery-section reveal">
        <div className="section-head">
          <p className="eyebrow">Galéria</p>
          <h2>Pillanatok</h2>
          <div className="gold-divider">
            <span>&#10022;</span>
          </div>
          <p className="section-lead">
            Néhány kedvenc közös képünk. Az esküvő után ide kerülnek majd a nap
            legszebb fotói is.
          </p>
        </div>
        <div className="gallery-track" aria-label="Lapozható képgaléria" tabIndex="0">
          {galleryImages.map((image, index) => (
            <figure className="gallery-card" key={image.alt}>
              <button
                type="button"
                className="gallery-card-open"
                onClick={() => openLightbox(index)}
                aria-label={`${image.alt} megnyitása nagyban`}
              >
                <img src={image.src} alt={image.alt} loading="lazy" />
              </button>
            </figure>
          ))}
        </div>
      </section>

      {lightboxIndex !== null && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Galéria nagyított nézet"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            className="gallery-lightbox-close"
            onClick={() => setLightboxIndex(null)}
            aria-label="Nagyított kép bezárása"
          >
            ×
          </button>
          <button
            type="button"
            className="gallery-lightbox-arrow gallery-lightbox-prev"
            onClick={(event) => {
              event.stopPropagation()
              showPreviousLightboxImage()
            }}
            aria-label="Előző kép"
          >
            ‹
          </button>
          <figure
            className="gallery-lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={galleryImages[lightboxIndex].src}
              alt={galleryImages[lightboxIndex].alt}
            />
          </figure>
          <button
            type="button"
            className="gallery-lightbox-arrow gallery-lightbox-next"
            onClick={(event) => {
              event.stopPropagation()
              showNextLightboxImage()
            }}
            aria-label="Következő kép"
          >
            ›
          </button>
        </div>
      )}
    </main>
  )
}

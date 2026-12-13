import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import brandSeal from '../assets/ln-seal.svg'

function getUserName(user) {
  return user?.user_metadata?.name || user?.email || ''
}

function isAdmin(user) {
  return user?.app_metadata?.role === 'admin'
}

const homepageSections = [
  { hash: 'invitation', label: 'Meghívó' },
  { hash: 'quick-actions', label: 'Gyors elérés' },
  { hash: 'story', label: 'Az út idáig' },
  { hash: 'important-info', label: 'Fontos információk' },
  { hash: 'schedule', label: 'Menetrend' },
  { hash: 'dress-code', label: 'Dress code' },
  { hash: 'gallery', label: 'Galéria' },
]

export default function Layout({ children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false)
  const [user, setUser] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    async function loadSession() {
      const { data } = await supabase.auth.getSession()

      setUser(data.session?.user || null)
    }

    loadSession()

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user || null)
      },
    )

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    setIsAdminMenuOpen(isAdmin(user))
  }, [user?.id, user?.app_metadata?.role])

  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() => {
        document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth' })
      })
      return
    }

    window.scrollTo(0, 0)
  }, [location.pathname, location.hash])

  function closeMenu() {
    setIsMenuOpen(false)
  }

  function navigateFromMenu(path) {
    closeMenu()
    navigate(path)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    closeMenu()
    navigate('/')
  }

  return (
    <>
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Lilla és Norbi főoldal">
          <img className="brand-seal" src={brandSeal} alt="" aria-hidden="true" />
          <span>Lilla & Norbi</span>
          <small>2027. június 5.</small>
        </Link>

        <div className="header-actions">
          {user && (
            <Link className="user-chip" to="/profile" aria-label={`Profil: ${getUserName(user)}`}>
              <span className="user-icon" aria-hidden="true" />
              <span>{getUserName(user)}</span>
            </Link>
          )}

          <button
            className="menu-toggle"
            type="button"
            aria-expanded={isMenuOpen}
            aria-controls="main-menu"
            aria-label="Menü megnyitása"
            onClick={() => setIsMenuOpen((current) => !current)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        <nav
          id="main-menu"
          className={`main-menu ${isMenuOpen ? 'is-open' : ''}`}
          aria-label="Fő navigáció"
        >
          {user ? (
            <>
              <Link to="/profile" onClick={closeMenu}>Profil</Link>
              <Link to="/rsvp" onClick={closeMenu}>Visszajelzés</Link>
              <button type="button" onClick={handleSignOut}>Kijelentkezés</button>
            </>
          ) : (
            <>
              <Link to="/rsvp" onClick={closeMenu}>Visszajelzés</Link>
              <Link to="/login" onClick={closeMenu}>Bejelentkezés / regisztráció</Link>
            </>
          )}
          {isAdmin(user) && (
            <div className="menu-group">
              <button
                type="button"
                aria-expanded={isAdminMenuOpen}
                aria-controls="admin-submenu"
                onClick={() => setIsAdminMenuOpen((current) => !current)}
              >
                Admin oldalak
              </button>
              <div
                id="admin-submenu"
                className={`submenu ${isAdminMenuOpen ? 'is-open' : ''}`}
              >
                <button type="button" onClick={() => navigateFromMenu('/admin')}>Vendéglista</button>
                <button type="button" onClick={() => navigateFromMenu('/admin/rooms')}>
                  Szobabeosztás
                </button>
                <button type="button" onClick={() => navigateFromMenu('/admin/schedule')}>
                  Menetrend
                </button>
                <button type="button" onClick={() => navigateFromMenu('/admin/seating')}>
                  Ülésrend
                </button>
                <button type="button" onClick={() => navigateFromMenu('/admin/budget')}>
                  Költségvetés
                </button>
                <button type="button" onClick={() => navigateFromMenu('/admin/tasks')}>
                  Feladatok
                </button>
                <button type="button" onClick={() => navigateFromMenu('/admin/wishlist')}>
                  Wishlist
                </button>
                <button type="button" onClick={() => navigateFromMenu('/admin/notes')}>
                  Jegyzetek
                </button>
              </div>
            </div>
          )}
          {homepageSections.map((section) => (
            <Link
              key={section.hash}
              to={`/#${section.hash}`}
              onClick={closeMenu}
            >
              {section.label}
            </Link>
          ))}
        </nav>
      </header>

      {children}

      <footer className="site-footer">
        <p>Kapcsolat</p>
        <a href="mailto:lilla.matyasi@gmail.com">lilla.matyasi@gmail.com</a>
        <a href="mailto:norbi.ruszin@gmail.com">norbi.ruszin@gmail.com</a>
      </footer>
    </>
  )
}

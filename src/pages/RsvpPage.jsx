import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Monogram from '../components/Monogram'
import { supabase } from '../lib/supabase'

const allergyOptions = ['gluténérzékeny', 'laktózérzékeny', 'egyéb']

function createGuest(name = '', allergiesText = '', accommodationRequested = false) {
  const allergyList = allergiesText
    .split(',')
    .map((allergy) => allergy.trim())
    .filter(Boolean)
  const knownAllergies = allergyList.filter((allergy) =>
    allergyOptions.includes(allergy),
  )
  const otherAllergies = allergyList.filter(
    (allergy) => !allergyOptions.includes(allergy),
  )

  return {
    name,
    allergies: otherAllergies.length > 0 ? [...knownAllergies, 'egyéb'] : knownAllergies,
    otherAllergy: otherAllergies.join(', '),
    accommodationRequested: Boolean(accommodationRequested),
  }
}

function formatAllergies(guest) {
  return guest.allergies
    .map((allergy) => {
      if (allergy === 'egyéb') {
        return guest.otherAllergy.trim()
      }

      return allergy
    })
    .filter(Boolean)
    .join(', ')
}

export default function RsvpPage() {
  const [currentUser, setCurrentUser] = useState(null)
  const [response, setResponse] = useState('')
  const [guestCount, setGuestCount] = useState(1)
  const [guests, setGuests] = useState([createGuest()])
  const [hasResponded, setHasResponded] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [hasRsvpLoadError, setHasRsvpLoadError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [authMode, setAuthMode] = useState(null)
  const [guestEmail, setGuestEmail] = useState('')
  const [guestName, setGuestName] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState('')
  const [authModalMode, setAuthModalMode] = useState(null)

  useEffect(() => {
    async function loadRsvp() {
      const { data: userData, error: userError } = await supabase.auth.getUser()

      if (userError && userError.name !== 'AuthSessionMissingError') {
        setHasRsvpLoadError(true)
        setStatusMessage(`Nem sikerült ellenőrizni a bejelentkezést: ${userError.message}`)
        setIsLoading(false)
        return
      }

      const user = userData?.user || null

      if (!user) {
        setIsLoading(false)
        setIsEditing(true)
        return
      }

      const userName = user.user_metadata?.name || user.email || ''

      setCurrentUser(user)
      setGuests([createGuest(userName)])

      const { data, error } = await supabase
        .from('guests')
        .select('id, name, response, allergies, accommodation_requested')
        .eq('user_id', user.id)
        .order('id')

      if (error) {
        setHasRsvpLoadError(true)
        setStatusMessage(`Nem sikerült betölteni a korábbi visszajelzést: ${error.message}`)
        setIsLoading(false)
        return
      }

      if (data?.length > 0) {
        const isAttending = data.some((guest) => guest.response)
        const savedGuests = data.map((guest) => createGuest(
          guest.name,
          guest.allergies || '',
          guest.accommodation_requested,
        ))

        setHasResponded(true)
        setIsEditing(false)
        setResponse(isAttending ? 'yes' : 'no')
        setGuestCount(isAttending ? data.length : 1)
        setGuests(isAttending ? savedGuests : savedGuests.slice(0, 1))
      } else {
        setIsEditing(true)
      }

      setIsLoading(false)
    }

    loadRsvp()

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null)
    })

    return () => authListener.subscription.unsubscribe()
  }, [])

  function handleResponseChange(nextResponse) {
    setResponse(nextResponse)
    setStatusMessage('')

    if (nextResponse === 'no') {
      setGuestCount(1)
      setGuests([createGuest(
        guests[0]?.name || currentUser?.user_metadata?.name || currentUser?.email || guestName,
      )])
    } else if (guests.length === 1 && !guests[0].name.trim()) {
      setGuests([createGuest(guestName)])
    }
  }

  function handleGuestNameChange(value) {
    setGuestName(value)

    setGuests((currentGuests) => {
      if (currentGuests.length === 0) {
        return [createGuest(value)]
      }

      return currentGuests.map((guest, index) =>
        index === 0 ? { ...guest, name: value } : guest,
      )
    })
  }

  function chooseAuthMode(mode) {
    setAuthMode(mode)
    setStatusMessage('')
    setGuestName(currentUser?.user_metadata?.name || '')
  }

  function openAuthModal(mode) {
    setAuthModalMode(mode)
    setAuthPassword('')
    setAuthPasswordConfirm('')
    setStatusMessage('')
  }

  function closeAuthModal() {
    setAuthModalMode(null)
  }

  async function handleLogin(event) {
    event.preventDefault()
    setStatusMessage('')

    if (!guestEmail || !authPassword) {
      setStatusMessage('Add meg az email címedet és a jelszavadat.')
      return
    }

    setIsSubmitting(true)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: guestEmail,
      password: authPassword,
    })

    if (error) {
      setIsSubmitting(false)
      setStatusMessage(`Nem sikerült a belépés: ${error.message}`)
      return
    }

    setCurrentUser(data.user)
    setAuthMode('login')
    setAuthPassword('')
    setAuthModalMode(null)

    const { data: existingRows, error: loadError } = await supabase
      .from('guests')
      .select('id, name, response, allergies, accommodation_requested')
      .eq('user_id', data.user.id)
      .order('id')

    if (loadError) {
      setIsSubmitting(false)
      setHasRsvpLoadError(true)
      setStatusMessage(`Sikeresen beléptél, de nem sikerült betölteni a korábbi visszajelzést: ${loadError.message}`)
      return
    }

    if (existingRows?.length > 0) {
      const isAttending = existingRows.some((guest) => guest.response)
      const savedGuests = existingRows.map((guest) => createGuest(
        guest.name,
        guest.allergies || '',
        guest.accommodation_requested,
      ))

      setIsSubmitting(false)
      setHasResponded(true)
      setIsEditing(false)
      setResponse(isAttending ? 'yes' : 'no')
      setGuestCount(isAttending ? existingRows.length : 1)
      setGuests(isAttending ? savedGuests : savedGuests.slice(0, 1))
      setStatusMessage('Sikeresen bejelentkeztél. A korábbi válaszodat módosíthatod.')
    } else {
      setIsSubmitting(false)
      setHasResponded(false)
      setIsEditing(true)
      const saved = await handleSubmit(null, 'login', data.user)

      if (saved) {
        setStatusMessage('Sikeresen bejelentkeztél. Folytathatod a visszajelzést.')
      }
    }
  }

  function handleGuestCountChange(event) {
    const rawCount = event.target.value

    setGuestCount(rawCount)

    if (rawCount === '') {
      setStatusMessage('')
      return
    }

    const nextCount = Number(rawCount)

    if (!Number.isInteger(nextCount) || nextCount < 1 || nextCount > 10) {
      setStatusMessage('A létszám 1 és 10 közötti egész szám legyen.')
      return
    }

    setStatusMessage('')
    setGuests((currentGuests) => {
      const nextGuests = [...currentGuests]

      while (nextGuests.length < nextCount) {
        nextGuests.push(createGuest())
      }

      return nextGuests.slice(0, nextCount)
    })
  }

  function handleGuestCountBlur() {
    const nextCount = Number(guestCount)

    if (!Number.isInteger(nextCount) || nextCount < 1 || nextCount > 10 || nextCount !== guests.length) {
      setGuestCount(guests.length)
      setStatusMessage('')
    }
  }

  function updateGuest(index, field, value) {
    setGuests((currentGuests) =>
      currentGuests.map((guest, guestIndex) =>
        guestIndex === index ? { ...guest, [field]: value } : guest,
      ),
    )
  }

  function toggleAllergy(index, allergy) {
    setGuests((currentGuests) =>
      currentGuests.map((guest, guestIndex) => {
        if (guestIndex !== index) {
          return guest
        }

        const allergies = guest.allergies.includes(allergy)
          ? guest.allergies.filter((currentAllergy) => currentAllergy !== allergy)
          : [...guest.allergies, allergy]

        return { ...guest, allergies }
      }),
    )
  }

  async function handleSubmit(event, submitMode = authMode, accountUserOverride = null) {
    event?.preventDefault()
    setStatusMessage('')

    if (hasRsvpLoadError) {
      setStatusMessage('A korábbi visszajelzést nem sikerült betölteni. Frissítsd az oldalt mentés előtt.')
      return false
    }

    const effectiveAuthMode = submitMode || authMode

    if (!response) {
      setStatusMessage('Kérlek válaszd ki, hogy részt tudsz-e venni.')
      return false
    }

    const attending = response === 'yes'
    const guestsToSave = attending ? guests : [guests[0]]

    if (guestsToSave.some((guest) => !guest.name.trim())) {
      setStatusMessage('Kérlek add meg minden vendég nevét.')
      return false
    }

    const submittedGuestCount = Number(guestCount)

    if (attending && (
      !Number.isInteger(submittedGuestCount)
      || submittedGuestCount < 1
      || submittedGuestCount > 10
      || submittedGuestCount !== guestsToSave.length
    )) {
      setStatusMessage('A létszám 1 és 10 közötti egész szám legyen.')
      return false
    }

    if (!accountUserOverride && !currentUser && effectiveAuthMode === 'guest' && !guestEmail.trim()) {
      setStatusMessage('A visszajelzéshez add meg az email címedet.')
      return false
    }

    if (!accountUserOverride && !currentUser && effectiveAuthMode === 'register') {
      if (!guestEmail.trim()) {
        setStatusMessage('A regisztrációhoz add meg az email címedet.')
        return false
      }
      if (!authPassword || authPassword.length < 6) {
        setStatusMessage('A jelszónak legalább 6 karakter hosszúnak kell lennie.')
        return false
      }
      if (authPassword !== authPasswordConfirm) {
        setStatusMessage('A két jelszó nem egyezik.')
        return false
      }
    }

    setIsSubmitting(true)

    if (!accountUserOverride && !currentUser && effectiveAuthMode === 'guest') {
      const guestRows = guestsToSave.map((guest) => ({
        name: guest.name.trim(),
        response: attending,
        allergies: attending ? formatAllergies(guest) : '',
        accommodation_requested: attending ? guest.accommodationRequested : false,
      }))

      const { error } = await supabase.rpc('submit_guest_rsvp', {
        p_email: guestEmail.trim(),
        p_guests: guestRows,
      })

      setIsSubmitting(false)

      if (error) {
        setStatusMessage(`Nem sikerült menteni a visszajelzést: ${error.message}`)
        return false
      }

      setHasResponded(true)
      setIsEditing(false)
      setStatusMessage('Sikeresen visszajeleztél. Ezt a választ regisztráció nélkül később már nem tudod módosítani.')
      return true
    }

    let accountUser = accountUserOverride || currentUser

    if (!accountUser && effectiveAuthMode === 'register') {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: guestEmail.trim(),
        password: authPassword,
        options: {
          data: {
            name: guestsToSave[0].name.trim(),
          },
        },
      })

      if (signUpError) {
        setIsSubmitting(false)
        setStatusMessage(`Nem sikerült a regisztráció: ${signUpError.message}`)
        return false
      }

      accountUser = signUpData.session?.user || null

      if (!accountUser) {
        const guestRows = guestsToSave.map((guest) => ({
          name: guest.name.trim(),
          response: attending,
          allergies: attending ? formatAllergies(guest) : '',
          accommodation_requested: attending ? guest.accommodationRequested : false,
        }))

        const { error: guestSaveError } = await supabase.rpc('submit_guest_rsvp', {
          p_email: guestEmail.trim(),
          p_guests: guestRows,
        })

        setIsSubmitting(false)

        if (guestSaveError) {
          setStatusMessage(`A fiók létrejött, de nem sikerült menteni a visszajelzést: ${guestSaveError.message}`)
          return false
        }

        setHasResponded(true)
        setIsEditing(false)
        setStatusMessage('A visszajelzést elmentettük. Erősítsd meg az emailedet, hogy később módosíthasd a válaszod.')
        return true
      }

      setCurrentUser(accountUser)
    }

    if (!accountUser) {
      setIsSubmitting(false)
      setStatusMessage('Válassz egy visszajelzési módot, vagy jelentkez be a meglévő fiókodba.')
      return false
    }

    const rows = guestsToSave.map((guest) => ({
      name: guest.name.trim(),
      response: attending,
      allergies: attending ? formatAllergies(guest) : '',
      accommodation_requested: attending ? guest.accommodationRequested : false,
    }))

    const { error } = await supabase.rpc('save_user_rsvp', { p_guests: rows })

    setIsSubmitting(false)

    if (error) {
      setStatusMessage(`Nem sikerült menteni az RSVP választ: ${error.message}`)
      return false
    }

    setAuthMode(null)
    setAuthPassword('')
    setAuthPasswordConfirm('')
    setHasResponded(true)
    setIsEditing(false)
    setStatusMessage('Sikeresen visszajeleztél. Később a profilodon belül is módosíthatod a választ.')
    return true
  }

  if (isLoading) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <Monogram />
          <p className="eyebrow">RSVP</p>
          <h1>Betöltés...</h1>
        </section>
      </main>
    )
  }

  return (
    <main className="auth-page rsvp-page">
      <section className="auth-card rsvp-card">
        <Monogram />
        <p className="eyebrow">Visszajelzés</p>
        <h1>RSVP</h1>

        {hasResponded && !isEditing ? (
          <div className="rsvp-summary">
            <p className="form-message">
              {statusMessage || 'Már válaszoltál. Köszönjük, hogy visszajeleztél.'}
            </p>
            {currentUser && (
              <button type="button" onClick={() => setIsEditing(true)}>
                Válasz módosítása
              </button>
            )}
          </div>
        ) : (
          <form className="auth-form rsvp-form" onSubmit={handleSubmit}>
            {!currentUser && (
              <div className="rsvp-account-fields">
                <label htmlFor="rsvp-email">Email cím *</label>
                <input
                  id="rsvp-email"
                  type="email"
                  placeholder="email@example.com"
                  autoComplete="email"
                  value={guestEmail}
                  onChange={(event) => setGuestEmail(event.target.value)}
                  required
                />

                <label htmlFor="rsvp-name">Név *</label>
                <input
                  id="rsvp-name"
                  type="text"
                  placeholder="Teljes neved"
                  autoComplete="name"
                  value={guestName}
                  onChange={(event) => handleGuestNameChange(event.target.value)}
                  required
                />
              </div>
            )}

            <fieldset>
              <legend>Részt tudsz venni az esküvőn? *</legend>
              <label className="choice-card">
                <input
                  type="radio"
                  name="response"
                  checked={response === 'yes'}
                  onChange={() => handleResponseChange('yes')}
                />
                Ott leszek
              </label>
              <label className="choice-card">
                <input
                  type="radio"
                  name="response"
                  checked={response === 'no'}
                  onChange={() => handleResponseChange('no')}
                />
                Sajnos nem tudok részt venni az esküvőn
              </label>
            </fieldset>

            {response === 'yes' && (
              <>
                <label htmlFor="guest-count">Hányan érkeztek? *</label>
                <input
                  id="guest-count"
                  type="number"
                  min="1"
                  max="10"
                  value={guestCount}
                  onChange={handleGuestCountChange}
                  onBlur={handleGuestCountBlur}
                />

                <div className="guest-list">
                  {guests.map((guest, index) => (
                    <fieldset className="guest-card" key={`guest-${index + 1}`}>
                      <legend>{index + 1}. vendég</legend>

                      {index > 0 && (
                        <>
                          <label htmlFor={`guest-name-${index}`}>Név *</label>
                          <input
                            id={`guest-name-${index}`}
                            type="text"
                            value={guest.name}
                            onChange={(event) => updateGuest(index, 'name', event.target.value)}
                            required
                          />
                        </>
                      )}

                      <p>Ételallergia</p>
                      <div className="allergy-options">
                        {allergyOptions.map((allergy) => (
                          <label key={allergy} className="checkbox-row">
                            <input
                              type="checkbox"
                              checked={guest.allergies.includes(allergy)}
                              onChange={() => toggleAllergy(index, allergy)}
                            />
                            {allergy}
                          </label>
                        ))}
                      </div>

                      {guest.allergies.includes('egyéb') && (
                        <input
                          type="text"
                          placeholder="Egyéb allergia"
                          value={guest.otherAllergy}
                          onChange={(event) =>
                            updateGuest(index, 'otherAllergy', event.target.value)
                          }
                        />
                      )}

                      <p>Helyszíni szállás</p>
                      <label className="checkbox-row accommodation-choice">
                        <input
                          type="checkbox"
                          checked={guest.accommodationRequested}
                          onChange={(event) =>
                            updateGuest(index, 'accommodationRequested', event.target.checked)
                          }
                        />
                        Szeretnék a helyszínen aludni
                      </label>
                      <p className="accommodation-note">
                        A helyszínen rendelkezésünkre áll korlátozott számban egyszerű (nagy részben emeletes ágyas) szálláslehetőség.
                        Sajnos nem tudunk mindenkinek szállást biztosítani, ez most csak egy igényfelmérés; később
                        visszajelzünk a szobabeosztást illetően.
                      </p>
                    </fieldset>
                  ))}
                </div>
              </>
            )}

            {statusMessage && <p className="form-message">{statusMessage}</p>}

            {!hasRsvpLoadError && !currentUser && response && guestName.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim()) ? (
              <div className="rsvp-option-grid rsvp-submit-options">
                <button
                  type="button"
                  className="rsvp-submit-option rsvp-submit-guest"
                  onClick={() => handleSubmit(null, 'guest')}
                  disabled={isSubmitting}
                >
                  <strong>Beküldés regisztráció nélkül</strong>
                  <span>Később nem tudod módosítani a válaszod.</span>
                </button>
                <button
                  type="button"
                  className="rsvp-submit-option rsvp-submit-preferred"
                  onClick={() => openAuthModal('register')}
                  disabled={isSubmitting}
                >
                  <strong>Beküldés regisztrációval</strong>
                  <span>Később is módosíthatod a válaszod.</span>
                </button>
                <button
                  type="button"
                  className="rsvp-submit-option"
                  onClick={() => openAuthModal('login')}
                  disabled={isSubmitting}
                >
                  <strong>Már van fiókom</strong>
                  <span>Belépés és visszajelzés</span>
                </button>
              </div>
            ) : hasRsvpLoadError ? (
              <p className="form-message" role="alert">
                {statusMessage || 'A visszajelzés betöltése nem sikerült. Frissítsd az oldalt mentés előtt.'}
              </p>
            ) : currentUser ? (
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Beküldés...' : 'Beküldés'}
              </button>
            ) : (
              <p className="form-message" role="status">
                {!response
                  ? 'Válaszd ki a részvételi szándékodat a beküldéshez.'
                  : !guestName.trim()
                    ? 'Add meg a neved a beküldéshez.'
                    : 'Adj meg érvényes email-címet a beküldéshez.'}
              </p>
            )}
          </form>
        )}

        {authModalMode && (
          <div
            className="rsvp-auth-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeAuthModal()
            }}
          >
            <section
              className="rsvp-auth-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rsvp-auth-title"
            >
              <button
                type="button"
                className="rsvp-auth-close"
                onClick={closeAuthModal}
                aria-label="Bezárás"
              >
                ×
              </button>
              <p className="eyebrow">{authModalMode === 'register' ? 'Új fiók' : 'Bejelentkezés'}</p>
              <h2 id="rsvp-auth-title">
                {authModalMode === 'register' ? 'Regisztráció és visszajelzés' : 'Belépés és visszajelzés'}
              </h2>

              <form
                className="auth-form rsvp-auth-form"
                onSubmit={authModalMode === 'register'
                  ? (event) => {
                      event.preventDefault()
                      closeAuthModal()
                      handleSubmit(null, 'register')
                    }
                  : handleLogin}
              >
                <label htmlFor="rsvp-modal-email">Email cím *</label>
                <input
                  id="rsvp-modal-email"
                  type="email"
                  autoComplete="email"
                  value={guestEmail}
                  onChange={(event) => setGuestEmail(event.target.value)}
                  required
                />

                <label htmlFor="rsvp-modal-password">
                  Jelszó *
                </label>
                <input
                  id="rsvp-modal-password"
                  type="password"
                  autoComplete={authModalMode === 'register' ? 'new-password' : 'current-password'}
                  value={authPassword}
                  onChange={(event) => setAuthPassword(event.target.value)}
                  required
                />

                {authModalMode === 'register' && (
                  <>
                    <label htmlFor="rsvp-modal-password-confirm">Jelszó újra *</label>
                    <input
                      id="rsvp-modal-password-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={authPasswordConfirm}
                      onChange={(event) => setAuthPasswordConfirm(event.target.value)}
                      required
                    />
                  </>
                )}

                {statusMessage && <p className="form-message">{statusMessage}</p>}

                <button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Feldolgozás...'
                    : authModalMode === 'register'
                      ? 'Regisztráció és visszajelzés'
                      : 'Belépés és visszajelzés'}
                </button>
              </form>
            </section>
          </div>
        )}

        <Link className="text-link" to="/">Vissza a főoldalra</Link>
      </section>
    </main>
  )
}

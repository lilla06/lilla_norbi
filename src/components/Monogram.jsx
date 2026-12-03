import lnMonogram from '../assets/ln-monogram-only.svg'

export default function Monogram({ className = '' }) {
  return (
    <img
      className={`monogram ${className}`.trim()}
      src={lnMonogram}
      alt="Lilla és Norbi"
    />
  )
}

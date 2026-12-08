import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import LegalPage from '../components/LegalPage.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { db } from '../lib/firebase.js'
import { BAN_MONTHS, STRIKE_LIMIT, STRIKE_WINDOW_DAYS } from '../lib/strikes.js'
import { OWNER } from '../lib/legal.js'

const MONTHLY_FEE = 'R250'
const FREE_MONTHS = 3
const LAPSE_WAIT_MONTHS = 6
const CARD_FEE_PERCENT = 3.2
const CARD_FEE_FIXED = 2
const EFT_FEE_PERCENT = 2
const EFT_FEE_MIN = 2
const EXAMPLE_SALE = 1000
const EXAMPLE_FEE = (EXAMPLE_SALE * CARD_FEE_PERCENT) / 100 + CARD_FEE_FIXED
const NON_SOLICIT_MONTHS = 12
export const AGREEMENT_VERSION = '2026-12-08'

const CONFIRMATIONS = [
  'I have read and agree to the Supplier Rules and the Terms of Use.',
  `I will not collect, keep or use Zolara customers’ details to market to them or move them off Zolara, while I am a supplier and for ${NON_SOLICIT_MONTHS} months after I leave.`,
  'I understand that Zolara is a marketplace, and that I am responsible for my own products, services, delivery and quality.',
  'The information I have given is true, and I am authorised to sign for myself or my business.',
]

const RULES = {
  path: '/supplier-rules',
  title: 'Supplier Rules',
  intro:
    'How to join Zolara, what we expect, how you are paid, and what happens if standards slip. By applying to sell on Zolara, you agree to these rules and to the Terms of Use.',
  highlights: [
    `Your first ${FREE_MONTHS} months after approval are free. After that the supplier access fee is ${MONTHLY_FEE} per month, and Zolara takes no commission on your sales.`,
    `If you leave after your ${FREE_MONTHS} free months without subscribing, you must wait ${LAPSE_WAIT_MONTHS} months before you can be approved again.`,
    `PayFast’s payment processing fee on each sale is deducted from what we pay you. It depends on how the customer pays, and for a card payment it is currently ${CARD_FEE_PERCENT}% plus R${CARD_FEE_FIXED} before VAT. The exact fee for each sale shows on your Payments page.`,
    'Earnings are paid every two weeks into the bank account you give us.',
    `Customers you meet through Zolara may not be taken off Zolara, while you sell here and for ${NON_SOLICIT_MONTHS} months after you leave.`,
    `${STRIKE_LIMIT} valid complaints within ${STRIKE_WINDOW_DAYS} days means removal, and a ${BAN_MONTHS}-month wait before you can apply again.`,
  ],
  sections: [
    {
      heading: '1. Why we are careful about who joins',
      paras: [
        'Zolara is a calm, trusted place to buy and book from local South Africans. We take onboarding seriously, with real care for the public who spend on Zolara. Every supplier is reviewed so that the products and services we list are of good quality, and so that customers can shop and book with confidence.',
      ],
    },
    {
      heading: '2. Who can sell on Zolara',
      paras: [
        'We accept serious, reliable South African businesses and individuals who can deliver what they list. Before we approve you, we ask for:',
      ],
      bullets: [
        'A copy of your ID',
        'Business registration documents, if you are a registered business',
        'Proof of address',
        'Examples of your work or products',
        'References from customers or other businesses',
        'Your contact phone number and banking details, which are private to you and the Zolara team',
      ],
    },
    {
      heading: '3. Approval',
      paras: [
        'Approval is at our discretion. Your listings are hidden from customers until you are approved. We may ask for more information, and we may reject or remove a supplier who gives false information.',
      ],
    },
    {
      heading: '4. What cannot be listed',
      paras: [
        'Zolara welcomes suppliers in every category we offer, including businesses that compete with each other. The following cannot be listed:',
      ],
      bullets: [
        'Anything illegal, stolen or counterfeit.',
        'Weapons, ammunition and other dangerous goods.',
        'Regulated items such as alcohol, medicines and tobacco, unless you hold every licence the law requires and have shown it to us.',
        'Adult content and services.',
        'Misleading listings, including photos or claims that are not yours or not true.',
        'Listings that do not follow these rules will be removed.',
      ],
    },
    {
      heading: '5. Quality standards',
      bullets: [
        'Describe what you offer honestly, with clear photos and accurate prices.',
        'Only list stock you have, and keep stock levels and availability up to date.',
        'Deliver products and complete services on the time and terms you promise.',
        'Answer customer messages and questions promptly and politely.',
      ],
    },
    {
      heading: '6. Orders, bookings and payment',
      bullets: [
        'Customers send you a request. Accept or decline it as soon as you can. Customers cannot pay until you accept.',
        'Accepting an order takes the quantity off your stock. If you cancel an accepted order that has not been paid, the stock is returned.',
        'Once the customer has paid through PayFast, you will be emailed and can go ahead. You may only mark an order shipped or a booking completed after the customer has paid.',
        'A paid order or booking cannot be cancelled by you on Zolara. Please contact the Zolara team if there is a problem.',
        'Mark orders as shipped and delivered, and bookings as completed, promptly and honestly. A sale counts towards your balance only after that.',
      ],
    },
    {
      heading: '7. Refunds',
      bullets: [
        'A customer can ask Zolara for a refund on a paid order or booking. Zolara reviews each request.',
        'While a refund request is open, do not ship the order or mark the booking completed until Zolara has decided.',
        'If a refund is approved, the sale no longer counts towards your balance, and we will contact you if it affects a payout.',
      ],
    },
    {
      heading: '8. Customer details',
      paras: [
        'You will see customers’ names, emails, phone numbers and addresses so you can fulfil their order or booking. Use them only for that purpose, and never share them or use them for anything else. You must protect them as required by the Protection of Personal Information Act 4 of 2013.',
      ],
      bullets: [
        'Do not copy, export or build your own list or database of Zolara customers.',
        'Do not use their details for marketing, promotions or broadcast messages.',
        'Delete any copies once they are no longer needed for the order or booking, unless the law requires you to keep them.',
        'Tell Zolara straight away if customer details are lost, leaked or accessed by someone who should not have them.',
      ],
    },
    {
      heading: '9. Keeping customers on Zolara',
      paras: [
        `While you are a supplier, and for ${NON_SOLICIT_MONTHS} months after you leave or are removed, you may not do any of the following with a customer you met through Zolara:`,
      ],
      bullets: [
        'Invite or encourage them to order, book or pay outside Zolara.',
        'Contact them to move their business to you, another business or another platform.',
        'Give or sell their details to anyone else.',
        'This does not apply to a customer you can show was already your customer before their first Zolara order or booking with you.',
        'Breaking this section can lead to immediate removal, and Zolara may claim any loss it suffers and take legal action.',
      ],
    },
    {
      heading: '10. Customer feedback and complaints',
      paras: [
        'After a service is completed or an order is delivered, customers can tell us whether they were satisfied. We take service seriously, and we read every complaint. A satisfaction score appears on your profile once you have enough reviews.',
      ],
    },
    {
      heading: '11. Warnings and removal',
      paras: [
        `We review each complaint before it counts, and you can respond to a complaint before a decision is made. Valid complaints are handled in steps, counted over a rolling ${STRIKE_WINDOW_DAYS} days:`,
      ],
      bullets: [
        'Complaint 1: a written warning.',
        'Complaint 2: a final warning.',
        `Complaint ${STRIKE_LIMIT}: removal from the Zolara supplier database. A removed supplier must wait ${BAN_MONTHS} months before applying to join again.`,
        'Serious misconduct, such as fraud, can lead to immediate removal.',
      ],
    },
    {
      heading: '12. Fair play',
      paras: [
        `Zolara is owned by ${OWNER}. R&R Site Solutions, a division of ${OWNER}, also sells on Zolara as its founding supplier and a preferred supplier, and its listings may be shown first and marked as such. It competes with other suppliers on the same terms as everyone else. Zolara uses administrator access to bookings, orders and supplier details only to run the marketplace, and not for the benefit of any supplier.`,
      ],
    },
    {
      heading: '13. Fees and payouts',
      bullets: [
        `Your first ${FREE_MONTHS} months after approval are free. After that, the supplier access fee is ${MONTHLY_FEE} per month, deducted from your balance.`,
        `If you leave Zolara after your ${FREE_MONTHS} free months without subscribing, you must wait ${LAPSE_WAIT_MONTHS} months before you can be approved to sell on Zolara again.`,
        'Zolara takes no commission on your sales.',
        `PayFast, our payment provider, charges a processing fee on every customer payment. The fee depends on how the customer pays. PayFast’s published rates are currently ${CARD_FEE_PERCENT}% plus R${CARD_FEE_FIXED} for a credit or cheque card payment and ${EFT_FEE_PERCENT}% (minimum R${EFT_FEE_MIN}) for Instant EFT, both before VAT. Other payment methods cost differently, and PayFast may change its rates.`,
        'We deduct the fee PayFast charges for each sale from what we pay you for that sale. The exact fee for each sale shows on your Payments page.',
        `For example, on a card payment of R${EXAMPLE_SALE.toLocaleString('en-ZA')} the fee is R${EXAMPLE_FEE.toLocaleString('en-ZA')} before VAT, so about R${(EXAMPLE_SALE - EXAMPLE_FEE).toLocaleString('en-ZA')} counts towards your balance.`,
        'Zolara pays your earnings every two weeks into the bank account you give us, after PayFast fees, your subscription and any other amount you owe are deducted. Keep your banking details accurate. We may delay a payout while we confirm a change to them.',
      ],
    },
    {
      heading: '14. Your responsibilities',
      paras: [
        'You are responsible for your own taxes, licences, insurance and compliance with the law, including the Consumer Protection Act 68 of 2008 in the way you sell.',
        'To the extent the law allows, you agree to cover Zolara for claims, losses and costs caused by your products or services, your breach of these rules or your misuse of customer details.',
      ],
    },
    {
      heading: '15. Zolara’s role',
      paras: [
        'Zolara is a marketplace that connects customers with independent suppliers. Suppliers, not Zolara, provide the products and services listed and are responsible for delivery, timing and quality. To the extent the law allows, Zolara is not responsible for delays or problems with a supplier’s products or services, including where a supplier does not deliver. Nothing in these rules limits any rights a customer has under South African law.',
      ],
    },
  ],
}

function SignaturePad({ onChange }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const length = useRef(0)
  const last = useRef(null)

  function point(e) {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    }
  }

  function start(e) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    last.current = point(e)
  }

  function move(e) {
    if (!drawing.current) return
    const next = point(e)
    const ctx = canvasRef.current.getContext('2d')
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#1f1f1f'
    ctx.beginPath()
    ctx.moveTo(last.current.x, last.current.y)
    ctx.lineTo(next.x, next.y)
    ctx.stroke()
    length.current += Math.hypot(next.x - last.current.x, next.y - last.current.y)
    last.current = next
  }

  function end() {
    if (!drawing.current) return
    drawing.current = false
    if (length.current > 60) onChange(canvasRef.current.toDataURL('image/png'))
  }

  function clear() {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    length.current = 0
    onChange('')
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={600}
        height={200}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Draw your signature"
        className="w-full touch-none rounded-xl border border-gold/50 bg-white"
      />
      <button type="button" onClick={clear} className="py-2 text-sm font-medium text-emerald-brand underline">
        Clear signature
      </button>
    </div>
  )
}

function SignAgreement() {
  const { user, profile, loading } = useAuth()
  const uid = user?.uid
  const [status, setStatus] = useState('loading')
  const [name, setName] = useState('')
  const [business, setBusiness] = useState('')
  const [ticks, setTicks] = useState(() => CONFIRMATIONS.map(() => false))
  const [signature, setSignature] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!uid) return
    let active = true
    setStatus('loading')
    getDoc(doc(db, 'supplierAgreements', `${uid}_${AGREEMENT_VERSION}`))
      .then((snap) => active && setStatus(snap.exists() ? 'signed' : 'unsigned'))
      .catch(() => active && setStatus('unsigned'))
    return () => {
      active = false
    }
  }, [uid])

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy) return
    setError('')
    if (!name.trim()) return setError('Please enter your full name.')
    if (!ticks.every(Boolean)) return setError('Please tick every box.')
    if (!signature) return setError('Please draw your signature.')
    setBusy(true)
    try {
      await setDoc(doc(db, 'supplierAgreements', `${uid}_${AGREEMENT_VERSION}`), {
        uid,
        email: user.email,
        fullName: name.trim(),
        businessName: business.trim(),
        signature,
        confirmations: CONFIRMATIONS,
        agreementText: JSON.stringify(RULES.sections),
        version: AGREEMENT_VERSION,
        signedAt: serverTimestamp(),
      })
      setStatus('signed')
    } catch {
      setError('We could not save your signature. Please try again.')
    }
    setBusy(false)
  }

  const box = 'mx-auto my-8 max-w-3xl rounded-xl border border-gold/50 bg-white p-5'
  const input = 'mt-1 w-full rounded-lg border border-gold/50 px-3 py-2'

  if (loading) return <div className={box}>Loading…</div>

  if (!uid) {
    return (
      <div className={box}>
        <Link
          to="/login"
          state={{ from: { pathname: '/supplier-rules' } }}
          className="font-medium text-emerald-brand underline"
        >
          Log in
        </Link>{' '}
        to sign the supplier agreement.
      </div>
    )
  }

  if (profile?.role !== 'seller') return null

  if (status === 'loading') return <div className={box}>Loading…</div>

  if (status === 'signed') {
    return (
      <div className={box} role="status">
        You have signed the current supplier agreement. Thank you.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={`${box} flex flex-col gap-4`}>
      <h2 className="text-xl font-medium text-emerald-brand">Sign the supplier agreement</h2>

      <label className="text-sm">
        Full name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} />
      </label>

      <label className="text-sm">
        Business name (if any)
        <input value={business} onChange={(e) => setBusiness(e.target.value)} className={input} />
      </label>

      {CONFIRMATIONS.map((text, i) => (
        <label key={text} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={ticks[i]}
            onChange={(e) => setTicks(ticks.map((t, j) => (j === i ? e.target.checked : t)))}
            className="mt-1 h-5 w-5 flex-none accent-emerald-brand"
          />
          <span>{text}</span>
        </label>
      ))}

      <div>
        <p className="mb-1 text-sm">Signature (use your finger or mouse)</p>
        <SignaturePad onChange={setSignature} />
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}

      <button
        disabled={busy}
        className="min-h-[48px] rounded-full bg-emerald-brand px-6 py-3 font-medium text-cream disabled:opacity-60"
      >
        {busy ? 'Saving…' : 'Sign agreement'}
      </button>
    </form>
  )
}

export default function SupplierRules() {
  return (
    <>
      <LegalPage doc={RULES} />
      <SignAgreement />
    </>
  )
}
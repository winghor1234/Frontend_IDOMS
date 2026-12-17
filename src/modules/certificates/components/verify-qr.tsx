import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

import { verifyUrl } from '../model/types'

/** QR code of the public verify URL, as an <img>. */
export function VerifyQr({
  token,
  size = 96,
}: {
  token: string
  size?: number
}) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    let live = true
    QRCode.toDataURL(verifyUrl(token), { margin: 1, width: size * 2 })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(undefined))
    return () => {
      live = false
    }
  }, [token, size])
  return src ? (
    <img src={src} width={size} height={size} alt="QR" className="block" />
  ) : (
    <div style={{ width: size, height: size }} className="rounded bg-muted" />
  )
}

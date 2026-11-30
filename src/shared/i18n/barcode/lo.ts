import type { BarcodeI18nBundle } from './en'

export const lo: BarcodeI18nBundle = {
  barcode: {
    label: 'ບາໂຄດ',
    placeholder: 'ບໍ່ບັງຄັບ',
    generate: 'ສ້າງ',
    copy: 'ສຳເນົາ',
    copied: 'ສຳເນົາບາໂຄດແລ້ວ',
    scan: 'ສະແກນບາໂຄດ',
    nothingToCopy: 'ບໍ່ມີຫຍັງໃຫ້ສຳເນົາ',
    nothingToCopyHint: 'ໃສ່ ຫຼື ສ້າງບາໂຄດກ່ອນ.',
    copyFailed: 'ສຳເນົາບໍ່ໄດ້',
    copyFailedHint: 'ຖືກປະຕິເສດການເຂົ້າເຖິງຄລິບບອດ.',
    invalid: {
      ean13Length: 'EAN-13 ຕ້ອງມີ 13 ໂຕເລກ.',
      ean13Check: 'ໂຕເລກກວດສອບ EAN-13 ບໍ່ຖືກຕ້ອງ.',
      ean8: 'EAN-8 ຕ້ອງມີ 8 ໂຕເລກ.',
      upcaLength: 'UPC-A ຕ້ອງມີ 12 ໂຕເລກ.',
      upcaCheck: 'ໂຕເລກກວດສອບ UPC-A ບໍ່ຖືກຕ້ອງ.',
      upce: 'UPC-E ຕ້ອງມີ 6–8 ໂຕເລກ.',
      code128: 'CODE128 ຕ້ອງມີ 1–80 ໂຕອັກສອນ.',
      code39: 'CODE39 ຮັບໄດ້ແຕ່ A–Z, 0–9 ແລະ -. $/+%.',
      itf: 'ITF ຕ້ອງມີຈຳນວນໂຕເລກເປັນຄູ່.',
      qr: 'ຂໍ້ມູນ QR ຍາວເກີນໄປ.',
      plu: 'PLU ຕ້ອງມີ 4–5 ໂຕເລກ.',
      spaces: 'ບາໂຄດຫ້າມມີຊ່ອງວ່າງ.',
    },
  },
}

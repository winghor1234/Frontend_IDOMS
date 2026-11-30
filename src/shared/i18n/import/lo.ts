import type { ImportChromeI18nBundle } from './en'

export const lo: ImportChromeI18nBundle = {
  import: {
    downloadTemplate: 'ດາວໂຫຼດແມ່ແບບ',
    steps: { upload: 'ອັບໂຫຼດ', result: 'ຜົນລັບ' },
    upload: {
      description:
        'ດາວໂຫຼດແມ່ແບບ, ຕື່ມຂໍ້ມູນໜຶ່ງແຖວຕໍ່ໜຶ່ງລາຍການ, ຈາກນັ້ນອັບໂຫຼດໄຟລ໌ .xlsx ເພື່ອເບິ່ງການປ່ຽນແປງກ່ອນນຳເຂົ້າ.',
      drop: 'ວາງໄຟລ໌ .xlsx ຂອງທ່ານທີ່ນີ້',
      hint: 'ຮັບສະເພາະໄຟລ໌ .xlsx ເທົ່ານັ້ນ',
      browse: 'ເລືອກໄຟລ໌',
      replace: 'ປ່ຽນໄຟລ໌',
      parsing: 'ກຳລັງອ່ານໄຟລ໌ຂອງທ່ານ…',
    },
    footer: {
      importValid_one: 'ນຳເຂົ້າ {{count}} ແຖວ',
      importValid_other: 'ນຳເຂົ້າ {{count}} ແຖວ',
      nothingValid: 'ແກ້ໄຂຢ່າງໜ້ອຍໜຶ່ງແຖວກ່ອນນຳເຂົ້າ',
      skippedNotice_one: 'ຈະຂ້າມ {{count}} ແຖວ — ແກ້ໄຂ ຫຼື ນຳເຂົ້າສ່ວນທີ່ເຫຼືອກ່ອນ.',
      skippedNotice_other: 'ຈະຂ້າມ {{count}} ແຖວ — ແກ້ໄຂ ຫຼື ນຳເຂົ້າສ່ວນທີ່ເຫຼືອກ່ອນ.',
      uploadDifferent: 'ອັບໂຫຼດໄຟລ໌ອື່ນ',
    },
    serverErrors: {
      // Raised by every importer that has a `barcode` column: the shape check runs in the dry
      // run so a mistyped check digit names the one bad cell, rather than throwing a 422 from
      // `*.barcode-guard.ts` that would kill the whole chunk at commit.
      barcodeInvalid:
        '“{{value}}” ບໍ່ສາມາດໃຊ້ເປັນລະຫັດສະແກນໄດ້ — ກວດເບິ່ງວ່າມີຊ່ອງຫວ່າງ ຫຼື ເລກກວດສອບພິມຜິດ.',
      branchNotFound: 'ບໍ່ມີສາຂາຊື່ “{{value}}” ໃນອົງກອນນີ້',
      barcodeForbidden: 'ການປ່ຽນບາໂຄດ “{{value}}” ຕ້ອງການສິດອະນຸຍາດບາໂຄດຂອງໂມດູນນີ້.',
      branchBarcodeNotFound: 'ບໍ່ມີສາຂາທີ່ມີບາໂຄດ “{{value}}”.',
      barcodeConflict: '“{{value}}” ເປັນຂອງລາຍການອື່ນແລ້ວ — ບາໂຄດຕ້ອງບໍ່ຊ້ຳກັນທົ່ວອົງກອນ.',
      // Raised by the shared trashed-conflict mapper, so it belongs to every importer at once:
      // a soft-deleted row still owns its barcode / code / email, and the unique index is not
      // partial on `deleted_at`. Only fires on the WRITE, so no dry run can warn about it first.
      conflict_with_trashed:
        '“{{value}}” ຍັງຖືກໃຊ້ໂດຍ “{{trashed_label}}” ທີ່ຢູ່ໃນຖັງຂີ້ເຫຍື້ອ. ກູ້ຄືນ ຫຼື ລຶບຖາວອນກ່ອນ ຈຶ່ງຈະໃຊ້ຄ່ານີ້ໄດ້ອີກ.',
      duplicateInFile: 'ມີແຖວກ່ອນໜ້າໃນໄຟລ໌ນີ້ໃຊ້ຄ່ານີ້ແລ້ວ — ຈະນຳເຂົ້າສະເພາະແຖວທຳອິດ.',
      NOT_ATTEMPTED: 'ຍັງບໍ່ໄດ້ສົ່ງ — ການນຳເຂົ້າຢຸດກ່ອນຮອດແຖວນີ້',
    },
    preview: {
      rowColumn: 'ແຖວ',
    },
    skipped: {
      rows_one:
        '{{count}} ແຖວບໍ່ສາມາດໃຊ້ໄດ້ ແລະ ຖືກຂ້າມໄປ. ສ່ວນທີ່ເຫຼືອໃນໄຟລ໌ຂອງທ່ານຍັງຖືກນຳເຂົ້າຕາມປົກກະຕິ:',
      rows_other:
        '{{count}} ແຖວບໍ່ສາມາດໃຊ້ໄດ້ ແລະ ຖືກຂ້າມໄປ. ສ່ວນທີ່ເຫຼືອໃນໄຟລ໌ຂອງທ່ານຍັງຖືກນຳເຂົ້າຕາມປົກກະຕິ:',
      more: '…ແລະ ອີກ {{count}} ແຖວ.',
    },
    summary: {
      created: 'ສ້າງແລ້ວ: {{count}}',
      updated: 'ອັບເດດແລ້ວ: {{count}}',
      failed: 'ລົ້ມເຫຼວ: {{count}}',
      notAttempted: 'ຍັງບໍ່ໄດ້ສົ່ງ: {{count}}',
      sheetCount_one: '{{count}} ແຖວໃນ {{sheet}}',
      sheetCount_other: '{{count}} ແຖວໃນ {{sheet}}',
      willCreateLabel: 'ຈະຖືກສ້າງ',
      willUpdateLabel: 'ຈະຖືກອັບເດດ',
      needsAttentionLabel: 'ຕ້ອງແກ້ໄຂ',
      description:
        'ກວດເບິ່ງຕົວເລກເຫຼົ່ານີ້ກ່ອນຈະໄປຕໍ່ — ຖ້າແຖວຕົວຢ່າງຂອງແມ່ແບບຍັງຢູ່ໃນໄຟລ໌ຂອງທ່ານ ມັນຈະຖືກນຳເຂົ້າດ້ວຍ.',
      checking: 'ກຳລັງກວດໄຟລ໌ຂອງທ່ານກັບຂໍ້ມູນທີ່ມີຢູ່…',
    },
    filters: {
      all: 'ທັງໝົດ',
      willCreate: 'ໃໝ່',
      willUpdate: 'ອັບເດດ',
      needsAttention: 'ຕ້ອງແກ້ໄຂ',
      search: 'ຄົ້ນຫາດ້ວຍຊື່ ຫຼື ອີເມວ',
      showing: 'ສະແດງ {{shown}} ຈາກ {{total}}',
      nextIssue: 'ບັນຫາຕໍ່ໄປ',
      noMatches: 'ບໍ່ມີແຖວທີ່ກົງກັບຕົວກອງນີ້.',
    },
    progress: {
      importing: 'ກຳລັງນຳເຂົ້າ {{done}} ຈາກ {{total}}…',
      keepOpen: 'ກະລຸນາເປີດໜ້ານີ້ໄວ້ຈົນກວ່າຈະສຳເລັດ.',
      tally: 'ສ້າງ {{created}} · ອັບເດດ {{updated}} · ລົ້ມເຫຼວ {{failed}}',
      stop: 'ຢຸດການນຳເຂົ້າ',
      stopHint: 'ແຖວທີ່ນຳເຂົ້າໄປແລ້ວຈະຍັງຄົງຢູ່.',
    },
    result: {
      title: 'ນຳເຂົ້າສຳເລັດ',
      description: 'ໄຟລ໌ຂອງທ່ານຖືກນຳເຂົ້າແລ້ວ.',
      allFailed: 'ບໍ່ມີແຖວໃດຖືກນຳເຂົ້າ. ແກ້ໄຂຂໍ້ຜິດພາດຂ້າງລຸ່ມແລ້ວລອງໃໝ່.',
      stoppedTitle: 'ການນຳເຂົ້າຖືກຢຸດ',
      stoppedDescription_one:
        'ນຳເຂົ້າແລ້ວ {{imported}} ແຖວກ່ອນຢຸດ. {{count}} ແຖວຍັງບໍ່ໄດ້ສົ່ງ — ສະແດງຢູ່ລຸ່ມ ແລະ ຢູ່ໃນໄຟລ໌ດາວໂຫລດ',
      stoppedDescription_other:
        'ນຳເຂົ້າແລ້ວ {{imported}} ແຖວກ່ອນຢຸດ. {{count}} ແຖວຍັງບໍ່ໄດ້ສົ່ງ — ສະແດງຢູ່ລຸ່ມ ແລະ ຢູ່ໃນໄຟລ໌ດາວໂຫລດ',
      notAttemptedRows: 'ແຖວ {{from}}–{{to}} ຍັງບໍ່ໄດ້ສົ່ງ',
      failedRows: 'ແຖວທີ່ບໍ່ສາມາດນຳເຂົ້າໄດ້',
      warnings: 'ນຳເຂົ້າແລ້ວ ແຕ່ມີຄຳເຕືອນ',
      downloadFailed: 'ດາວໂຫຼດແຖວທີ່ລົ້ມເຫຼວ',
      downloadFailedHint:
        'ເປີດເປັນໄຟລ໌ Excel ທີ່ມີສະເພາະແຖວເຫຼົ່ານັ້ນ ໃນຮູບແບບເກົ່າ — ແກ້ໄຂແລ້ວອັບໂຫຼດຄືນໃໝ່.',
      fixRemaining: 'ແກ້ໄຂແຖວທີ່ລົ້ມເຫຼວ',
    },
    leaveGuard: {
      title: 'ອອກໄປໂດຍບໍ່ນຳເຂົ້າບໍ?',
      description:
        'ແຖວທີ່ທ່ານແກ້ໄຂໄວ້ຍັງບໍ່ໄດ້ຖືກນຳເຂົ້າເທື່ອ. ຖ້າອອກໄປຕອນນີ້ ການປ່ຽນແປງຂອງທ່ານຈະຖືກຍົກເລີກ.',
      confirm: 'ອອກໂດຍບໍ່ນຳເຂົ້າ',
      committing: {
        title: 'ອອກໄປໃນຂະນະທີ່ກຳລັງນຳເຂົ້າບໍ?',
        description:
          'ການນຳເຂົ້າຍັງດຳເນີນຢູ່. ແຖວທີ່ນຳເຂົ້າແລ້ວຈະຍັງຄົງຢູ່ ແຕ່ຖ້າອອກໄປຕອນນີ້ ທ່ານຈະບໍ່ເຫັນຜົນລັບ.',
        confirm: 'ອອກໄປເລີຍ',
      },
    },
    errors: {
      unreadableFile: 'ບໍ່ສາມາດອ່ານໄຟລ໌ນີ້ເປັນ .xlsx ໄດ້.',
      noSheet: 'ບໍ່ພົບຊີດ “{{sheet}}” ໃນໄຟລ໌ນີ້.',
      noRows: 'ບໍ່ພົບແຖວຂໍ້ມູນໃນໄຟລ໌.',
      tooManyRows:
        'ໄຟລ໌ນີ້ມີ {{count}} ແຖວ — ນຳເຂົ້າໄດ້ສູງສຸດ {{max}} ແຖວ. ກະລຸນາແບ່ງເປັນຫຼາຍໄຟລ໌.',
      unknownColumns:
        'ບໍ່ຮູ້ຈັກຖັນເຫຼົ່ານີ້ໃນ “{{sheet}}”: {{columns}}. ຖ້າທ່ານປ່ຽນຊື່ຖັນ ກະລຸນາດາວໂຫຼດແມ່ແບບໃໝ່.',
      missingName: 'ແຖວ {{row}} ໃນ “{{sheet}}” ບໍ່ມີຊື່.',
      badNumber: '“{{value}}” ບໍ່ແມ່ນຕົວເລກ.',
      groupedNumber:
        '“{{value}}” ຄືວ່າມີເຄື່ອງໝາຍຂັ້ນຫຼັກພັນ. ກະລຸນາຂຽນແບບບໍ່ມີເຄື່ອງໝາຍ — 25000 ບໍ່ແມ່ນ 25.000.',
      badChoice: '“{{value}}” ບໍ່ຢູ່ໃນຄ່າທີ່ອະນຸຍາດ ({{allowed}}).',
      replaceWithSkippedRows:
        '{{sheet}} ມີແຖວທີ່ໃຊ້ບໍ່ໄດ້ ແລະ ຖືກຂ້າມໄປ. ການເປີດໃຊ້ຄ່ານີ້ອາດລຶບຂໍ້ມູນທີ່ແຖວເຫຼົ່ານັ້ນຕັ້ງໃຈຮັກສາໄວ້ — ກະລຸນາອັບໂຫລດໄຟລ໌ທີ່ສະອາດກ່ອນ.',
      noHeaderRow: 'ບໍ່ພົບແຖວຫົວຂໍ້ທີ່ຮັບຮູ້ໄດ້ໃນຊີດ {{sheet}} — ຕ້ອງມີຢ່າງໜ້ອຍ: {{expected}}.',
      badBoolean: '“{{value}}” ຕ້ອງເປັນ true ຫຼື false.',
      duplicateKey: 'ມີແຖວອື່ນໃຊ້ “{{value}}” ແລ້ວ.',
    },
    actions: {
      continue: 'ຕໍ່ໄປ',
      import: 'ນຳເຂົ້າ',
      back: 'ກັບຄືນ',
      done: 'ສຳເລັດ',
      importAnother: 'ນຳເຂົ້າໄຟລ໌ອື່ນ',
    },
    toast: {
      templateFailed: 'ບໍ່ສາມາດດາວໂຫຼດແມ່ແບບໄດ້',
    },
  },
}

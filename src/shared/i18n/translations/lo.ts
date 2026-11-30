/**
 * Shared strings for the per-locale CONTENT editor (`translations.*`), merged into the
 * global `translation` namespace by `core/i18n/register-all`.
 *
 * These are UI CHROME for the translation editor — the labels around the inputs. The values
 * a vendor types INTO those inputs are content, live in `entity_translation`, and never
 * appear in an i18n bundle. Keeping the two apart is the whole point of the feature.
 */
export const lo = {
  translations: {
    section: 'ການແປພາສາ',
    base: 'ພາສາຫຼັກ',
    language: 'ພາສາ',
    missing: 'ຍັງບໍ່ໄດ້ແປ',
    fallsBack: 'ຫວ່າງເປົ່າ — ຈະໃຊ້ພາສາຫຼັກແທນ.',
    hint: 'ຖ້າປະຫວ່າງໄວ້ ຈະສະແດງເປັນພາສາຫຼັກ.',
    saved: 'ບັນທຶກການແປແລ້ວ',
    saveFailed: 'ບໍ່ສາມາດບັນທຶກການແປໄດ້',
    baseEditedAbove: 'ພາສາຫຼັກແກ້ໄຂໄດ້ໃນຊ່ອງຂ້າງເທິງ.',
    createFirst: 'ບັນທຶກລາຍການນີ້ກ່ອນ ຈຶ່ງເພີ່ມການແປໄດ້.',
    importBaseIgnored: 'ພາສາຫຼັກມາຈາກຖັນທຳມະດາ — ຖັນນີ້ຈະຖືກຂ້າມເມື່ອນຳເຂົ້າ.',
    modeOne: 'ພາສາດຽວ',
    modeAll: 'ທຸກພາສາ',
    modeLabel: 'ຮູບແບບການແປ',
    progress: 'ແປແລ້ວ {{done}} ຈາກ {{total}}',
    copyFromBase: 'ສຳເນົາຈາກພາສາຫຼັກ',
    copiedFromBase: 'ສຳເນົາຈາກພາສາຫຼັກແລ້ວ',
    copyFromBaseEmpty: 'ຊ່ອງພາສາຫຼັກຍັງບໍ່ມີຂໍ້ມູນ.',
    savedWithRecord: 'ຈະຖືກບັນທຶກພ້ອມກັບລາຍການນີ້.',
    leaveGuard: {
      title: 'ອອກໂດຍບໍ່ບັນທຶກຄຳແປບໍ?',
      description: 'ຄຳແປຂອງທ່ານຍັງບໍ່ໄດ້ຖືກບັນທຶກເທື່ອ. ຖ້າອອກໄປຕອນນີ້ ຄຳແປຈະສູນຫາຍ.',
    },
    jumpTo: 'ໄປຫາພາສາ',
    allLanguagesHint: 'ທຸກພາສາພ້ອມກັນ. ຊ່ອງທີ່ຫວ່າງຈະໃຊ້ພາສາຫຼັກແທນ.',
    noOtherLanguages: 'ອົງກອນນີ້ເຜີຍແຜ່ພຽງພາສາດຽວ.',
    manage: 'ຈັດການ',
    manageAria: 'ຈັດການການແປພາສາ',
    missingPrefix: 'ຍັງຂາດ',
    allDone: 'ແປຄົບທຸກພາສາແລ້ວ',
    searchLanguages: 'ຄົ້ນຫາພາສາ…',
    noLanguageMatches: 'ບໍ່ພົບພາສາທີ່ຄົ້ນຫາ.',
    unsaved: 'ຍັງບໍ່ໄດ້ບັນທຶກ',
  },
} as const

import type { SearchI18nBundle } from './en'

export const lo: SearchI18nBundle = {
  search: {
    trigger: 'ຄົ້ນຫາ',
    triggerPlaceholder: 'ຄົ້ນຫາ…',
    title: 'ຄົ້ນຫາ',
    description: 'ຄົ້ນຫາໜ້າໃນພື້ນທີ່ເຮັດວຽກຂອງທ່ານ.',
    placeholder: 'ຄົ້ນຫາໜ້າ…',
    groups: {
      recent: 'ຫາກ່ອນໜ້ານີ້',
      navigation: 'ໄປທີ່',
      suggestions: 'ຄຳແນະນຳ',
    },
    states: {
      noResultsTitle: 'ບໍ່ພົບ “{{query}}”',
    },
    recents: {
      clear: 'ລ້າງ',
    },
    suggestions: {
      spelling: 'ກວດການສະກົດຄຳ',
      trash: 'ກວດເບິ່ງຖັງຂີ້ເຫຍື້ອ',
    },
    hints: {
      navigate: 'ເລື່ອນ',
      open: 'ເປີດ',
      close: 'ປິດ',
      shortcuts: 'ຄີລັດ',
    },
    a11y: {
      results_one: '{{count}} ຜົນລັບ',
      results_other: '{{count}} ຜົນລັບ',
      noResults: 'ບໍ່ມີຜົນລັບ',
    },
    shortcuts: {
      title: 'ຄີລັດແປ້ນພິມ',
      description: 'ທຸກຢ່າງທີ່ທ່ານເຮັດໄດ້ໂດຍບໍ່ຕ້ອງໃຊ້ເມົາສ໌.',
      sections: {
        general: 'ທົ່ວໄປ',
        palette: 'ໃນການຄົ້ນຫາ',
      },
      openSearch: 'ເປີດການຄົ້ນຫາ',
      toggleSidebar: 'ສະແດງ ຫຼື ເຊື່ອງແຖບເມນູ',
      openShortcuts: 'ສະແດງລາຍການນີ້',
      moveSelection: 'ເລື່ອນລະຫວ່າງຜົນລັບ',
      openResult: 'ເປີດຜົນລັບທີ່ເລືອກ',
      closeDialog: 'ປິດ',
    },
  },
}

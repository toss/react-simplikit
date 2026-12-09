import type { LocaleThemeStrings } from '../locales.mts';

export const ko: LocaleThemeStrings = {
  homeNavLabel: '홈',
  guideLabel: '가이드',
  referenceLabel: '레퍼런스',
  componentsLabel: '컴포넌트',
  hooksLabel: '훅',
  utilsLabel: '유틸리티',
  guidePages: {
    intro: '소개',
    whyReactSimplikitMatters: 'react-simplikit, 선택의 이유',
    installation: '설치하기',
    migratingToV1: 'v1으로 마이그레이션하기',
    useCases: '문제별 사용법',
    aiIntegration: 'AI 연동',
    designPrinciples: '설계 원칙',
    mobileWeb: '모바일 웹',
    contributing: '기여하기',
  },
  editLinkText: 'GitHub에서 수정하기',
  footerMessage: 'MIT 라이선스에 따라 배포됩니다.',
  search: {
    translations: {
      button: {
        buttonText: '검색',
        buttonAriaLabel: '검색',
      },
      modal: {
        backButtonTitle: '검색 닫기',
        displayDetails: '더보기',
        footer: {
          closeKeyAriaLabel: 'Escape 키',
          closeText: '닫기',
          navigateDownKeyAriaLabel: '아래 화살표',
          navigateText: '이동',
          navigateUpKeyAriaLabel: '위 화살표',
          selectKeyAriaLabel: 'Enter 키',
          selectText: '선택',
        },
        noResultsText: '검색 결과를 찾지 못했어요.',
        resetButtonTitle: '모두 지우기',
      },
    },
  },
};

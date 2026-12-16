// Everything the page says that the prototype did not: English only for now.
export const MESSAGES = {
  loading: {
    title: 'Loading your questionnaire',
    text: 'Please wait.',
  },
  noToken: {
    title: 'Please open the questionnaire from your diary',
    text: 'This questionnaire is opened from your time diary, which is where you log in. Open your diary, log in, and choose the questionnaire from there.',
    diary: 'Go to your diary',
  },
  expired: {
    title: 'Your login has ended',
    text: 'For your security you have been logged out. Please go back to your diary, log in again and choose the questionnaire. Your answers so far are saved.',
    diary: 'Go to your diary',
  },
  loadFailed: {
    title: 'We could not load your questionnaire',
    text: 'Check your connection and try again. Nothing you have answered has been lost.',
    retry: 'Try again',
  },
  ineligible: {
    title: 'Thank you for your interest',
    text: 'Your answers show that you cannot take part in this study. Thank you for your time. You can close this page.',
  },
  submitted: {
    title: 'Questionnaire completed',
    text: 'Thank you for completing the MUMTIME questionnaire.',
    diary: 'Continue to Time Diary',
  },
  saveFailed:
    'We could not save your answers. Check your connection. Your answers are still on this page and nothing has been lost.',
  submitFailed:
    'We could not send your questionnaire. Check your connection and try again. Your answers are still on this page.',
  tooLarge: 'Your answers are too large to be saved. Please contact the research team.',
  retry: 'Try again',
};

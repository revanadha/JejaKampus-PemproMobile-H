import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

const openReport = (reportId) => {
  navigationRef.navigate('Main', {
    screen: 'Home',
    params: { screen: 'ReportDetail', params: { reportId } },
  });
};

export const navigateToReport = (reportId, attempt = 0) => {
  if (!reportId) return;
  if (navigationRef.isReady()) {
    openReport(reportId);
    return;
  }
  if (attempt >= 20) return;
  setTimeout(() => navigateToReport(reportId, attempt + 1), 250);
};

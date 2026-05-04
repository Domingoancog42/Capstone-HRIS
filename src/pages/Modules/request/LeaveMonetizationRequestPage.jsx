import RequestPage from './RequestPage';

export default function LeaveMonetizationRequestPage(props) {
  return <RequestPage {...props} forceSelfService requestKind="monetization" />;
}

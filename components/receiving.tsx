export type ReceivingAccount={
  method:string; number:string; bank:string; title:string; version:string; enabled:boolean;
};
export function PaymentDestination({account}:{account:ReceivingAccount}){
  return <section className="destination">
    <strong>{account.bank||account.method}</strong>
    <div>Account title <b>{account.title}</b></div>
    <div>{account.bank?"Account number / IBAN":"Mobile number"} <b dir="ltr">{account.number}</b></div>
  </section>
}

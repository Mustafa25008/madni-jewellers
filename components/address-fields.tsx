import type { Shopper } from "../lib/shopper";
export function AddressFields({value,required=true}:{value?:Shopper["shipping"];required?:boolean}){
  return <>
                <label>
                  Street address
                  <input
                    name="address" defaultValue={value?.address}
                    required={required}
                    minLength={8}
                    maxLength={320}
                    autoComplete="street-address"
                  />
                </label>
                <div className="trio">
                  <label>
                    City
                    <input required={required} name="city" defaultValue={value?.city} maxLength={80} autoComplete="address-level2" />
                  </label>
                  <label>
                    Province
                    <select required={required} name="province" autoComplete="address-level1" defaultValue={value?.province??""}>
                      <option disabled={!!value || undefined} value="">
                        Select
                      </option>
                      {[
                        "Punjab",
                        "Sindh",
                        "Khyber Pakhtunkhwa",
                        "Balochistan",
                        "Islamabad",
                        "Azad Kashmir",
                        "Gilgit-Baltistan",
                      ].map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Postal code
                    <input
                      inputMode="numeric"
                      name="postal" defaultValue={value?.postal}
                      pattern="[0-9]{5}"
                      autoComplete="postal-code"
                      maxLength={5}
                    />
                  </label>
                </div>
  </>
}

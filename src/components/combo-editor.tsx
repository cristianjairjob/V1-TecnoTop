import type { ProductPageContent } from "@/lib/product-page-content";
import type { Combo } from "@/lib/combos";

export function ComboEditor({content, pair, family, change}: {
  content: ProductPageContent; pair: unknown; family: unknown; change: (value:ProductPageContent)=>void;
}) {
  const rows = content.combos ?? (content.singleOffer ? [1] : [1,2,3]).map(quantity=>({
    quantity, name:content.comboNames[quantity-1], price:Number(quantity===2?pair:quantity===3?family:0)||null
  }));
  const available = Array.from({length:20},(_,i)=>i+1).filter(q=>!rows.some(r=>r.quantity===q));
  function save(combos:Combo[]) {
    change({...content, combos, singleOffer:false});
  }
  function patch(q:number, value:Partial<Combo>) {
    save(rows.map(row=>row.quantity===q?{...row,...value}:row));
  }
  return <section style={{gridColumn:"1/-1",display:"grid",gap:12,minWidth:0}}>
    <strong>Opciones de compra ({rows.length})</strong>
    {rows.map(({quantity:q,name,price},index)=><fieldset key={q} style={{display:"grid",gap:10,border:"1px solid #7394b6",borderRadius:12,padding:14,minWidth:0}}>
      <legend>{q} {q===1?"unidad":"unidades"}</legend>
      <label>Nombre<input maxLength={60} value={name} onChange={e=>patch(q,{name:e.target.value})}/></label>
      {q===1?<small>Usa el precio individual del producto o variante.</small>:<label>Total en COP<input type="number" min={0.01} step="0.01" max={999999999} placeholder="Automático según cantidad" value={price??""} onChange={e=>patch(q,{price:e.target.value===""?null:Number(e.target.value)})}/></label>}
      <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
        {index>0&&<button type="button" onClick={()=>{const next=[...rows]; next.splice(index,1); next.splice(index-1,0,rows[index]); save(next);}}>↑ Subir</button>}
        <button type="button" disabled={rows.length===1} style={{color:"#dc4545"}} onClick={()=>save(rows.filter(r=>r.quantity!==q))}>Eliminar combo</button>
      </div>
    </fieldset>)}
    {available.length>0&&<label>+ Agregar combo<select value="" onChange={e=>{const quantity=Number(e.target.value); if(available.includes(quantity))save([...rows,{quantity,name:quantity===1?"Individual":"Combo x"+quantity,price:null}]);}}>
      <option value="">Elige la cantidad de unidades</option>{available.map(q=><option key={q} value={q}>{q} {q===1?"unidad":"unidades"}</option>)}
    </select></label>}
    <small>Conserva al menos una opción. Cada cantidad se puede usar una vez.</small>
  </section>;
}

#!/usr/bin/env python3
"""Offline XLSX to private JSON preparation; Python stdlib only, never imports data."""
import argparse, datetime as dt, hashlib, json, re, zipfile, xml.etree.ElementTree as ET
from pathlib import Path

NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
def sheets(z):
    w=ET.fromstring(z.read('xl/workbook.xml')); rel=ET.fromstring(z.read('xl/_rels/workbook.xml.rels')); targets={x.attrib['Id']:x.attrib['Target'] for x in rel}
    return {s.attrib['name']:'xl/'+targets[s.attrib['{'+NS['r']+'}id']].lstrip('/') for s in w.find('m:sheets',NS)}
def read_sheet(z,path):
    strings=[]
    if 'xl/sharedStrings.xml' in z.namelist(): strings=[''.join(t.text or '' for t in si.findall('.//m:t',NS)) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',NS)]
    root=ET.fromstring(z.read(path)); out=[]
    for row in root.findall('.//m:sheetData/m:row',NS):
        vals={}
        for c in row.findall('m:c',NS):
            col=re.match(r'[A-Z]+',c.attrib.get('r','')).group(0); v=c.find('m:v',NS); inline=c.find('m:is/m:t',NS); x=v.text if v is not None else (inline.text if inline is not None else '')
            if c.attrib.get('t')=='s' and x:x=strings[int(x)]
            vals[col]=x
        out.append(vals)
    if not out:return []
    # No openpyxl runtime: convert letters locally.
    def ix(s):
        n=0
        for c in s:n=n*26+ord(c)-64
        return n-1
    headers=[None]*max(map(ix,out[0].keys()))
    for k,v in out[0].items():
        i=ix(k)
        if i>=len(headers):headers.extend([None]*(i-len(headers)+1))
        headers[i]=v
    records=[]
    for row in out[1:]:
        item={}
        for k,v in row.items():
            i=ix(k)
            if i<len(headers) and headers[i]:item[str(headers[i]).strip()]=v
        if any(v not in ('',None) for v in item.values()):records.append(item)
    return records
def excel_date(value, date_only=False):
    n=float(value); base=dt.datetime(1899,12,30); value=base+dt.timedelta(days=n)
    return value.date().isoformat() if date_only else value
def as_int(v):
    if v in ('',None):return 0
    x=float(str(v).replace(',',''))
    if x<0 or not x.is_integer():raise ValueError('amount/quantity must be nonnegative integer')
    return int(x)
def order_utc(value):
    s=str(value)
    if re.fullmatch(r'\d+(?:\.\d+)?',s):
        d=excel_date(s).replace(tzinfo=dt.timezone(dt.timedelta(hours=8)))
        return d.astimezone(dt.timezone.utc).isoformat().replace('+00:00','Z')
    m=re.match(r'(.+?),\s*(\d{1,2}:\d{2})\s*GMT\+8$',s)
    if m:
        datepart=m.group(1).strip()
        months={'Jan':'Jan','Feb':'Feb','Mar':'Mar','Apr':'Apr','Mei':'May','Jun':'Jun','Jul':'Jul','Agu':'Aug','Agt':'Aug','Sep':'Sep','Okt':'Oct','Nov':'Nov','Des':'Dec'}
        for local,english in months.items(): datepart=re.sub(r'\b'+local+r'\b',english,datepart,flags=re.I)
        d=dt.datetime.strptime(datepart+' '+m.group(2),'%d %b %Y %H:%M').replace(tzinfo=dt.timezone(dt.timedelta(hours=8)))
    else: raise ValueError('unrecognized source datetime: '+s)
    return d.astimezone(dt.timezone.utc).isoformat().replace('+00:00','Z')
def search_utc(v):
    x=excel_date(v) if re.fullmatch(r'\d+(?:\.\d+)?',str(v)) else dt.datetime.fromisoformat(str(v).replace('Z','+00:00'))
    if x.tzinfo is None:x=x.replace(tzinfo=dt.timezone(dt.timedelta(hours=7)))
    return x.astimezone(dt.timezone.utc).isoformat().replace('+00:00','Z')
def source_fingerprint(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
    ap=argparse.ArgumentParser();ap.add_argument('workbook');ap.add_argument('--output-dir',default='storage/app/private/analytics/prepared');ap.add_argument('--overwrite',action='store_true');a=ap.parse_args();src=Path(a.workbook); out=Path(a.output_dir)
    if not src.is_file():raise SystemExit('Workbook missing')
    out.mkdir(parents=True,exist_ok=True); paths=[out/'search_logs.json',out/'orders.json']
    if not a.overwrite and any(p.exists() for p in paths):raise SystemExit('Output exists; pass --overwrite explicitly')
    with zipfile.ZipFile(src) as z:
        sm=sheets(z); logs=read_sheet(z,sm['05_Search_Log']); actual=read_sheet(z,sm['data_aktual']); dummy=read_sheet(z,sm['data_dummy'])
    fp=source_fingerprint(src)
    search=[]
    for r in logs:
        search.append({'search_id':r.get('search_id'),'timestamp_original':r.get('timestamp'),'timestamp_utc':search_utc(r.get('timestamp')),'source_timezone':'WIB','query':r.get('query'),'category_filter':r.get('category_filter'),'sort_by':r.get('sort_by'),'device':r.get('device'),'converted_to_inquiry':None,'data_source':r.get('data_source','simulasi')})
    orders=[]
    for typ,rows,tz,rate in [('actual',actual,'WITA',0.11),('simulated',dummy,'WITA',0.12)]:
        for r in rows:
            def date_value(key):
                v=r.get(key)
                if not v:return None
                return excel_date(v,True) if re.fullmatch(r'\d+(?:\.\d+)?',str(v)) else dt.date.fromisoformat(str(v)[:10]).isoformat()
            orders.append({'source_order_id':r.get('nomor_pesanan'),'source_type':typ,'source_label':r.get('data_source',typ),'order_timestamp_original':r.get('tanggal_pesanan'),'order_timestamp_utc':order_utc(r.get('tanggal_pesanan')),'source_timezone':tz,'estimated_arrival_utc':order_utc(r['estimasi_tiba']) if r.get('estimasi_tiba') else None,'shipment_start_date':date_value('mulai_dikirim'),'requested_arrival_date':date_value('permintaan_tiba'),'procurement_method':r.get('metode_pengadaan'),'order_status':r.get('status_pesanan'),'payment_status':r.get('status_pembayaran'),'shipping_status':r.get('status_pengiriman'),'subtotal_amount':as_int(r.get('harga_produk')),'shipping_amount':as_int(r.get('ongkos_kirim')),'tax_amount':as_int(r.get('ppn')),'tax_rate':rate,'total_amount':as_int(r.get('total_harga')),'quantity':as_int(r.get('kuantitas')),'product_code':r.get('product_id') or None,'product_name':r.get('nama_produk_estimasi'),'product_match_status':r.get('product_match_status','unverified') if typ=='actual' else 'unverified'})
    for path,dataset,records in [(paths[0],'catalog-iq-analytics-search-v1',search),(paths[1],'catalog-iq-analytics-orders-v1',orders)]:
        payload={'schema_version':1,'metadata':{'dataset_id':dataset,'source_filename':src.name,'source_fingerprint':fp,'source_version':'Mentor Safe (4)','export_timezone_contract':'UTC/WITA/WIB v1'},'records':records}
        path.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'source_sha256':fp,'sheets':list(sm),'search_records':len(search),'actual_order_records':len(actual),'simulated_order_records':len(dummy),'prepared_files':[str(p) for p in paths],'personal_fields_excluded':True},ensure_ascii=False))
if __name__=='__main__':main()

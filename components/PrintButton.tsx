"use client";

import { Download } from "lucide-react";

export default function PrintButton({label}:{label:string}){
  return <button className="btn" onClick={()=>window.print()}><Download size={13}/>{label}</button>;
}

import React from "react";
import { ChevronDown } from "lucide-react";
export const fmt = (n) => n.toLocaleString("en-US");
export function Select({ icon: Icon, ...props }) {
  return (
    <div className="select">
      {Icon && <Icon size={16} />}
      <select {...props} />
      <ChevronDown size={14} />
    </div>
  );
}

import{b as t,r as n,j as p,bq as s}from"./index-Dr76Vvnu.js";const a=n.forwardRef(({children:o,...e},i)=>p.jsx(s,{...e,ref:i,children:o})),r=({theme:o})=>`
&.MuiButtonBase-root {
  box-shadow: unset;
  text-transform: unset;
  &:hover: {
    box-shadow: unset,
  }
  &:active: {
    box-shadow: unset;
  }
  &.Mui-focusVisible {
    box-shadow: 0px 0px 0px 2px #FFFFFF, 0px 0px 0px 4px ${o.palette.primary.swatch[60]};
  }
  &.Mui-disabled {
    background-color: ${o.palette.common.swatch[20]};
    color: ${o.palette.common.swatch[60]};
  }
}
`,c=({theme:o})=>`
  &.MuiTabs-root {
    & .MuiTabs-flexContainer {
      gap: 32px;
    }
    & .MuiTabs-scroller {
      box-shadow: 0px -2px inset ${o.palette.common.swatch[30]};
    }
    & .MuiTab-root {
      text-transform: none;
      font-size: 18px;
      line-height: 24px;
      font-weight: 500;
      padding-left: 0px;
      padding-right: 0px;
      color: ${o.palette.common.swatch[70]};
      &:hover {
        color: ${o.palette.common.swatch[80]};
      }
      &:active {
        color: ${o.palette.common.swatch[90]};
      }
      &.Mui-selected {
        color: ${o.palette.primary.swatch[60]};
      }
      &.Mui-disabled {
        color: ${o.palette.common.swatch[50]};
        pointer: not-allowed;
      }
    }
    & .MuiTabs-indicator {
      border-radius: 2px;
    }
  }
`,l=({theme:o})=>`
  &.MuiTabs-root {
    min-height: 32px;
    & .MuiTab-root {
      text-transform: none;
      font-size: 16px;
      line-height: 20px;
      font-weight: 400;
      min-height: 32px;
      color: ${o.palette.common.swatch[70]};
      border-radius: 6px;
      padding: 4px 16px;
      margin-right: 4px;
      &:hover {
        background: ${o.palette.common.swatch[20]};
      }
      &:active {
        background: ${o.palette.common.swatch[30]};
      }
      &.Mui-selected {
        font-weight: 700;
        background: ${o.palette.primary.swatch[10]};
        color: ${o.palette.primary.swatch[60]};
      }
    }
    & .MuiTabs-indicator {
      display: none;
    }
  }
`,x=({theme:o})=>`
  &.MuiTabs-root {
    min-height: 32px;
    & .MuiTab-root {
      text-transform: none;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      letter-spacing: .03em;
      min-height: 24px;
      min-width: 46px;
      color: ${o.palette.text.primary};
      border-radius: 100px;
      border: 1px solid ${o.palette.common.swatch[30]};
      padding: 2px 8px;
      margin-right: 8px;
      &:hover {
        background: ${o.palette.common.swatch[20]};
      }
      &:active {
        background: ${o.palette.common.swatch[30]};
      }
      &.Mui-selected {
        border: none;
        background: ${o.palette.primary.main};
        color: ${o.palette.common.white};
      }
    }
    & .MuiTabs-indicator {
      display: none;
    }
  }
`,d=({theme:o})=>`
  &.MuiTabs-root {
    min-height: 24px;
    border-radius: 6px;
    & .MuiTab-root {
      text-transform: none;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      min-height: 24px;
      color: ${o.palette.common.swatch[70]};
      border-radius: 6px;
      padding: 1px;
      margin: 0;
      &:hover {
        background: ${o.palette.common.swatch[20]};
      }
      &:active {
        background: ${o.palette.common.swatch[30]};
      }
      &.Mui-selected {
        font-weight: 500;
        background: ${o.palette.common.white};
        color: ${o.palette.primary.swatch[60]};
        box-shadow: 0px 2px 4px 0px rgba(19, 22, 25, 0.10), 0px 4px 8px 0px rgba(19, 22, 25, 0.10);
        backdrop-filter: blur(5px);

      }
    }
    & .MuiTabs-indicator {
      display: none;
    }
  }
`,u=({theme:o})=>`
  &.MuiTabs-root {
    min-height: 24px;
    align-self: stretch;
    border-radius: 6px;
    background: ${o.palette.common.swatch[10]};
    & .MuiTabs-scroller {
      padding: 1px;
    }
    & .MuiTabs-flexContainer {
      gap: 4px;
    }
    & .MuiTab-root {
      text-transform: none;
      font-size: 14px;
      line-height: 20px;
      font-weight: 450;
      min-height: 24px;
      flex: 1 1 0px;
      color: ${o.palette.common.swatch[70]};
      border-radius: 5px;
      padding: 1px 4px;
      &:hover {
        background: ${o.palette.common.swatch[20]};
      }
      &:active {
        background: ${o.palette.common.swatch[30]};
      }
      &.Mui-selected {
        background: ${o.palette.common.white};
        color: ${o.palette.primary.swatch[60]};
        box-shadow: 0px 2px 4px 0px rgba(19, 22, 25, 0.1),
          0px 4px 8px 0px rgba(19, 22, 25, 0.1);

      }
    }
    & .MuiTabs-indicator {
      display: none;
    }
  }
`,h=t(a,{shouldForwardProp:()=>!0})(o=>`
    ${r(o)}
    ${c(o)}
    `);t(a,{shouldForwardProp:()=>!0})(o=>`
    ${r(o)}
    ${l(o)}
    `);const m=t(a,{shouldForwardProp:()=>!0})(o=>`
    ${r(o)}
    ${x(o)}
    `);t(a,{shouldForwardProp:()=>!0})(o=>`
      ${r(o)}
      ${d(o)}
      `);const g=t(a,{shouldForwardProp:()=>!0})(o=>`
  ${r(o)}
  ${u(o)}
  `),w=t(a)({".MuiTab-root":{padding:"0",textTransform:"none",minHeight:"32px",flexGrow:"1",fontWeight:400},minHeight:"32px",borderBottom:"1px solid #F1F4F6"});export{h as Z,m as a,w as b,g as c};

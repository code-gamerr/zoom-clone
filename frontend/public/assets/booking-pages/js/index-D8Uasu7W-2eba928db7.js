import{dr as f,ds as $,z as _,dt as z,r as D,j as o,aw as v,Y as C,du as S}from"./index-Dr76Vvnu.js";const j=z.div`
  position: relative;
  display: flex;
  flex-direction: row;
  justify-content: center;

  * {
    box-sizing: content-box;
  }

  .react-datepicker {
    font-family: ${({theme:e})=>e.typography.fontFamily};
    letter-spacing: .03em;
    border: 0px solid ${({theme:e})=>e.palette.common.swatch[30]};
    border-radius: 8px;
    font-size: ${e=>e.size==="small"?"0.875rem":"1rem"};;
    display: block;
  }

  .react-datepicker__day--outside-month {
    color: ${({theme:e})=>e.palette.common.swatch[60]};
    &.react-datepicker__day--disabled {
      color: ${({theme:e})=>e.palette.common.swatch[40]};
    }
  }

  .react-datepicker__navigation {
    height: 25px;
    width: 25px;
  }

  .react-datepicker__navigation--previous {
    background: url(${f}) no-repeat;
    background-size: contain;
    display: block;
    left: 15px;
    top: 15px;
  }

  .react-datepicker__navigation--next {
    background: url(${$}) no-repeat;
    background-size: contain;
    display: block;
    right: 15px;
    top: 15px;
  }

  .react-datepicker__current-month,
  .react-datepicker-time__header,
  .react-datepicker-year-header {
    padding: 2px 0px;
    font-size: ${e=>e.size==="small"?"1rem":"1.25rem"};
    font-weight: 510;
    color: ${({theme:e})=>e.palette.text.primary} !important;
  }

  .react-datepicker__current-month button {
    color: ${({theme:e})=>e.palette.text.primary};
    font-weight: 510;
    min-width: unset;
  }
  
  
  .react-datepicker__header {
    background-color: #fff;
    border-bottom: unset;
    padding-top: 0;
    ${e=>e.size==="small"?"padding-bottom: 0;":""};
  }

  .react-datepicker__day-name {
    color: ${({theme:e})=>e.palette.common.swatch[60]};
    font-weight: 510;
  }

  .react-datepicker__month-container {
    float: unset;
    width: 100%;
  }

  .react-datepicker__month {
    margin: 0.5rem 0;
  }

  .react-datepicker__day-names {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
  }

  .react-datepicker__week {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
  }

  .react-datepicker__day-name,
  .react-datepicker__day,
  .react-datepicker__time-name {
    margin: 0.2rem 0.1rem;
    padding: ${e=>e.size==="small"?"0.2rem":"0.75rem"};
    border-radius: 2rem;
  }

  .day-loading {
    -webkit-animation-duration: 1.25s;
    -webkit-animation-fill-mode: forwards;
    -webkit-animation-iteration-count: infinite;
    -webkit-animation-name: placeHolderShimmer;
    -webkit-animation-timing-function: linear;
    color: ${({theme:e})=>e.palette.common.swatch[60]};
    background: #e7eaed;
    background-image: linear-gradient(
      90deg, 
      rgba(255, 255, 255, 0) 0, 
      rgba(255, 255, 255, 0.2) 20%, 
      rgba(255, 255, 255, 0.5) 60%, 
      rgba(255, 255, 255, 0)
    );
    background-repeat: no-repeat;
  }

  @-webkit-keyframes placeHolderShimmer {
    0% {
      background-position: -40px 0
    }
    100% {
      background-position: 40px 0
    }
    
  }

  .day-unavailable {
    background-color: transparent;
    border: 1px solid transparent;
    color: ${({theme:e})=>e.palette.common.swatch[60]};
    font-weight: 500;
    &:hover {
      background-color: transparent;
      border: 1px solid transparent;
      box-shadow: initial;
      color: ${({theme:e})=>e.palette.common.swatch[60]};
      font-weight: 500;
    }
  }
  
  .day-available {
    font-weight: bold;
    border-radius: 2.25rem;
    color: ${({theme:e})=>e.palette.primary.swatch[60]};
    background-color: ${({theme:e})=>e.palette.primary.swatch[10]};
    &:hover {
      background-color: ${({theme:e})=>e.palette.primary.swatch[20]};
    }
  }
  
  .react-datepicker__day {
    transition: all 300ms;
    font-weight: 510;
  }

  .react-datepicker__day:hover,
  .react-datepicker__month-text:hover,
  .react-datepicker__quarter-text:hover,
  .react-datepicker__year-text:hover {
    border-radius: 2rem;
    background-color: ${({theme:e})=>e.palette.common.swatch[20]};
    color: ${({theme:e})=>e.palette.primary.swatch[70]};
  }

  .react-datepicker__day--keyboard-selected,
  .react-datepicker__month-text--keyboard-selected,
  .react-datepicker__quarter-text--keyboard-selected,
  .react-datepicker__year-text--keyboard-selected {
    border-radius: 2rem;
    background-color: ${({theme:e})=>e.palette.primary.swatch[20]};
    color: ${({theme:e})=>e.palette.primary.swatch[60]};
    &:hover {
      background-color: ${({theme:e})=>e.palette.primary.swatch[60]};
      color: #fff;
    }
  }

  .react-datepicker__day--selected,
  .react-datepicker__day--in-selecting-range,
  .react-datepicker__day--in-range,
  .react-datepicker__month-text--selected,
  .react-datepicker__month-text--in-selecting-range,
  .react-datepicker__month-text--in-range,
  .react-datepicker__quarter-text--selected,
  .react-datepicker__quarter-text--in-selecting-range,
  .react-datepicker__quarter-text--in-range,
  .react-datepicker__year-text--selected,
  .react-datepicker__year-text--in-selecting-range,
  .react-datepicker__year-text--in-range {
    background-color: ${({theme:e})=>e.palette.primary.swatch[60]};
    color: #fff;
    &:hover {
      background-color: ${({theme:e})=>e.palette.primary.swatch[60]};
      color: #fff;
    }
  }

  .react-datepicker__day--disabled, 
  .react-datepicker__month-text--disabled, 
  .react-datepicker__quarter-text--disabled, 
  .react-datepicker__year-text--disabled {
    color: ${({theme:e})=>e.palette.common.swatch[40]};
    font-weight: normal;
    &:hover {
      color: ${({theme:e})=>e.palette.common.swatch[40]};
      background: transparent;
    }
  }

  .react-datepicker__day--today,
  .react-datepicker__month-text--today,
  .react-datepicker__quarter-text--today,
  .react-datepicker__year-text--today {
    position: relative;
  }
  .react-datepicker__day--selected-multidate {
    color:  ${_.green[60]};
    background-color: ${_.green[10]};
    fontSize: 14px;
    fontWeight: 500;
    lineHeight: 20px;
  }
  .react-datepicker__day--today::after {
    content: '';
    background-color: ${({theme:e})=>e.palette.primary.swatch[60]};
    border-radius: 12px;
    display: block;
    height: 4px;
    width: 4px;
    top: calc(100% - ${e=>e.size==="small"?"0.65rem":"0.75rem"});
    left: calc(50% - 2px);
    position: absolute;
    &.react-datepicker__day--disabled {
      background-color: ${({theme:e})=>e.palette.common.swatch[40]};
    }
    &.react-datepicker__day--keyboard-selected,
    &.react-datepicker__day--selected
     {
      background-color: white;
    }
  }

  &.date-range-picker-horizontal {
    .react-datepicker__header {
      padding-top: 8px;
    }

    .react-datepicker__current-month,
    .react-datepicker-time__header,
    .react-datepicker-year-header {
      padding: 9px 0px;
    }

    .react-datepicker__month-container {
      float: left;
      width: auto;
    }

    .react-datepicker__month {
      margin: 0.5rem;
    }

    @media (max-width: 980px) {
      .react-datepicker {
        display: block;
      }

      .react-datepicker__month-container {
        float: unset;
        width: 100%;
      }

      .react-datepicker__month {
        margin: 0.5rem 0;
      }
    }
  }
}
`,c="multi-select-day-",k=e=>`${c}${e.getTime()}`,A=e=>({ArrowDown:7,ArrowLeft:-1,ArrowRight:1,ArrowUp:-7})[e],q=(e,a)=>e.getDate()===a.getDate()&&e.getFullYear()===a.getFullYear()&&e.getMonth()===a.getMonth();function L(e){const{containerClassName:a,dayClassName:g,loadingMonth:h,selectedDates:d,selectsMultiple:i,size:u,...y}=e,s=D.useRef(),b=t=>[g?.(t),...i?[k(t)]:[]].filter(Boolean).join(" "),x=t=>{const l=A(t.key),p=t.target.closest?.(`[class*="${c}"]`);if(!i||!l||!p)return;const w=[...p.classList].find(n=>n.startsWith(c)),m=Number(w?.slice(c.length));if(!Number.isFinite(m))return;const r=new Date(m);if(r.setDate(r.getDate()+l),!d?.some(n=>q(n,r)))return;t.preventDefault(),t.stopPropagation(),s.current?.querySelector(`.${k(r)}`)?.focus()};return o.jsxs(j,{className:a,onKeyDownCapture:x,ref:s,size:u,children:[o.jsx(v,{sx:{position:"absolute",zIndex:t=>t.zIndex.drawer+1,backgroundColor:"rgba(255, 255, 255, 0.7)"},open:h,children:o.jsx(C,{absolute:!0,size:"40"})}),o.jsx(S,{formatWeekDay:t=>t.substring(0,1),dayClassName:b,selectedDates:d,selectsMultiple:i,...y})]})}export{L as C};

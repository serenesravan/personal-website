export function CalendarMoon() {
  return (
    <svg className="calendar-moon" viewBox="0 0 710 900" aria-hidden="true">
      <path
        fill="#a7aab3"
        d="M277 3
          C212 4 146 20 95 62 C83 72 72 83 77 97
          C80 103 85 109 92 114 C99 119 106 121 114 123
          C143 131 173 139 201 152 C312 205 375 332 365 453
          C355 571 275 682 170 734 C141 748 111 757 76 759
          C58 760 38 759 25 769 C14 776 8 791 8 803
          C8 830 36 849 64 862 C93 876 123 884 152 889
          C280 911 417 877 521 798 C613 728 680 622 699 507
          C720 380 684 243 600 146 C520 56 399 2 277 3Z"
      />
      <g fill="none" stroke="#292d32" strokeWidth="14" strokeLinecap="round">
        <g className="calendar-moon-eyes">
          <path d="M425 389 C442 415 476 417 494 389 M572 389 C589 415 624 415 641 388" />
        </g>
        <path d="M494 473 C512 498 552 499 573 472" />
      </g>
    </svg>
  );
}

/** The skyline stays still while the cabin follows the cable. */
export function CampusLine() {
  return (
    <svg aria-hidden="true" className="campus-line" viewBox="0 0 212 76" fill="none">
      <circle cx="162" cy="39" r="24" fill="#ffcf58"/>
      <path d="M0 44 23 33 48 49 82 32 117 52 145 35 180 54 212 31V76H0Z" fill="#256273"/>
      <path d="m0 60 31-14 44 18 27-11 27 8 34-16 19 6 30-9v34H0Z" fill="#408b87"/>
      <g stroke="#092e40" strokeWidth="2" strokeLinejoin="round">
        <path d="M115 75V58h19V46h19v29m12 0V42h27v33" fill="#fff1bf"/>
        <path d="M160 43a18 18 0 0 1 36 0Zm-29 4 13-10 13 10Z" fill="#fa622d"/>
        <path d="M178 25V14l12 4-12 3" fill="#fff0c4"/>
        <path d="M171 48v7m7-7v7m7-7v7m-44-3v5m6-5v5m-26 7v5m6-5v5"/>
        <path d="M0 71q5-14 19-7 10-18 24 0 22-11 30 6 16-9 27 0 25-6 46 1 9-14 21-6 12-14 23 0 13-12 22 1v10H0Z" fill="#105060"/>
      </g>
      <path d="M-3 5 217 34" stroke="#89c5bf" strokeWidth="1.6"/>
      <g className="tram-car" stroke="#062332" strokeWidth="2" strokeLinejoin="round">
        <path d="M34 10v12" stroke="#ffdf86" />
        <path d="m28 9 12 2" strokeWidth="5" strokeLinecap="round"/>
        <path d="M24 21h20l5 10v12l-4 5H23l-4-5V31Z" fill="#ff6b32"/>
        <path d="M25 25h18l3 11H22Z" fill="#fff6d5"/>
        <path d="M34 25v11M22 41h24"/>
      </g>
    </svg>
  )
}

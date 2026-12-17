declare module '@/uni_modules/uni-calendar/calendar.js' {
  interface LunarDate {
    gzYear: string
    IMonthCn: string
    IDayCn: string
    isTerm: boolean
    Term: string | null
    nWeek: number
  }

  const calendar: {
    solar2lunar: (year: number, month: number, day: number) => LunarDate | -1
  }

  export default calendar
}

export interface MonthlyTarget<T = number> {
  month: number; // 1-12
  monthName: string;
  value: T;
}

export interface PlanTemplateDefinition {
  slug: string;
  title: string;
  vision: string;
  ownerInfo: {
    name: string;
    phone: string;
    email: string;
    sponsor: string;
    upline: string;
    uplineDirector: string;
    finalRank: string;
    totalTeams: number;
    totalDownlines: number;
    totalProspects: number;
    totalIncomeUsd: number;
    totalBibleChapters: number;
    totalPrayerHours: number;
    totalBooks: number;
  };
  startDate: string; // "2027-01-01"
  endDate: string; // "2027-12-31"
  launchWeekend: {
    startDate: string;
    endDate: string;
    focus: string;
  };
  areas: {
    key: "business" | "financial" | "health" | "spiritual" | "material";
    name: string;
    color: string;
    objectives: {
      title: string;
      description?: string;
      quarter?: number;
      keyResults: {
        slug: string;
        title: string;
        metricType: "counter" | "currency" | "boolean" | "duration" | "chapter_range";
        unit: string;
        targetTotal: number;
        isCumulative: boolean;
        statedMonthlyValues: number[];
        statedWeeklyValues: number[];
        statedDailyValues: number[];
      }[];
    }[];
  }[];
  milestones: {
    targetDate: string;
    rankCode: string;
    rankName: string;
    mainAchievement: string;
    nextAction: string;
  }[];
  materialGoals: {
    targetDate: string;
    item: string;
    month: string;
    notes: string;
    estimatedBudget?: number;
  }[];
  eventPlan: {
    theme: string;
    month: string;
    timeline: {
      date: string;
      milestone: string;
    }[];
  };
  timetableRules: {
    title: string;
    daysOfWeek: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
    startTime: string; // "HH:MM"
    endTime: string;
    durationMinutes: number;
    category: string;
    monthlyNightHours?: Record<number, number>; // month -> hours
  }[];
}

export const EMMANUEL_2027_TEMPLATE: PlanTemplateDefinition = {
  slug: "emmanuel-2027",
  title: "Emmanuel Olusola Ayobami — 2027 Yearly Goals & Action Plan",
  vision:
    "In 2027 I will grow from Full Distributor to Emerald Director, build a strong consistent team, earn $70,500, open and equip an office, and organise an event on the theme 'Shaping the Future of Young Minds'. I will do it while keeping my body healthy, finishing the whole Bible, and praying one hour every day.",
  ownerInfo: {
    name: "Emmanuel Olusola Ayobami",
    phone: "08146461953",
    email: "emmanuelcareer96@gmail.com",
    sponsor: "Mrs Adeleke",
    upline: "Miss Halimah",
    uplineDirector: "Mr Timileyin Samuel Fakulujo",
    finalRank: "Emerald Director",
    totalTeams: 41,
    totalDownlines: 738, // 41 * 18
    totalProspects: 2214, // 41 * 18 * 3
    totalIncomeUsd: 70500,
    totalBibleChapters: 1189,
    totalPrayerHours: 365,
    totalBooks: 4,
  },
  startDate: "2027-01-01",
  endDate: "2027-12-31",
  launchWeekend: {
    startDate: "2027-01-01",
    endDate: "2027-01-03",
    focus: "Launch weekend: setup the plan, pray, build the names list of 200+ people",
  },
  areas: [
    {
      key: "business",
      name: "Business & Prospecting",
      color: "#10b981", // Emerald
      objectives: [
        {
          title: "Build 41 New Teams and Reach Emerald Director",
          description: "Monthly team additions scaling from 1 in Jan to 6 in Dec for a cumulative total of 41 teams (738 downlines).",
          keyResults: [
            {
              slug: "teams_added",
              title: "Teams Added",
              metricType: "counter",
              unit: "teams",
              targetTotal: 41, // 1+1+2+3+3+3+3+4+6+5+4+6
              isCumulative: true,
              statedMonthlyValues: [1, 1, 2, 3, 3, 3, 3, 4, 6, 5, 4, 6],
              statedWeeklyValues: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
              statedDailyValues: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            },
            {
              slug: "downlines_added",
              title: "Downlines Added (teams x 18)",
              metricType: "counter",
              unit: "downlines",
              targetTotal: 738, // 41 * 18
              isCumulative: true,
              statedMonthlyValues: [18, 18, 36, 54, 54, 54, 54, 72, 108, 90, 72, 108],
              statedWeeklyValues: [4, 4, 9, 13, 13, 13, 13, 18, 27, 22, 18, 27],
              statedDailyValues: [1, 1, 1, 2, 2, 2, 2, 2, 4, 3, 2, 4],
            },
            {
              slug: "people_prospected",
              title: "People Prospected (Pure Activity Target)",
              metricType: "counter",
              unit: "people",
              targetTotal: 2214, // 54+54+108+162+162+162+162+216+324+270+216+324
              isCumulative: true,
              statedMonthlyValues: [54, 54, 108, 162, 162, 162, 162, 216, 324, 270, 216, 324],
              statedWeeklyValues: [14, 14, 28, 42, 42, 42, 42, 56, 77, 63, 56, 77],
              statedDailyValues: [2, 2, 4, 6, 6, 6, 6, 8, 11, 9, 8, 11],
            },
          ],
        },
      ],
    },
    {
      key: "financial",
      name: "Financial & Savings",
      color: "#6366f1", // Indigo
      objectives: [
        {
          title: "Earn $70,500 in 2027 & Save 10%",
          description: "Scale income from $2,000/mo in Jan to $10,000/mo in Q4. Save 10% toward investments and material goals.",
          keyResults: [
            {
              slug: "income_earned",
              title: "Total Income Earned (USD)",
              metricType: "currency",
              unit: "USD",
              targetTotal: 70500,
              isCumulative: true,
              statedMonthlyValues: [2000, 2000, 2500, 4000, 4000, 4000, 5000, 7000, 10000, 10000, 10000, 10000],
              statedWeeklyValues: [500, 500, 625, 1000, 1000, 1000, 1250, 1750, 2500, 2500, 2500, 2500],
              statedDailyValues: [67, 67, 83, 133, 133, 133, 167, 233, 333, 333, 333, 333],
            },
            {
              slug: "savings_saved",
              title: "10% Income Savings (USD)",
              metricType: "currency",
              unit: "USD",
              targetTotal: 7050,
              isCumulative: true,
              statedMonthlyValues: [200, 200, 250, 400, 400, 400, 500, 700, 1000, 1000, 1000, 1000],
              statedWeeklyValues: [50, 50, 62.5, 100, 100, 100, 125, 175, 250, 250, 250, 250],
              statedDailyValues: [6.7, 6.7, 8.3, 13.3, 13.3, 13.3, 16.7, 23.3, 33.3, 33.3, 33.3, 33.3],
            },
          ],
        },
      ],
    },
    {
      key: "spiritual",
      name: "Spiritual & Mental Growth",
      color: "#8b5cf6", // Purple
      objectives: [
        {
          title: "Bible Reading, Daily Prayer & Book Mastery",
          description: "Read 1,189 chapters (finish by 25 Oct), pray 365 hours (1 hr/day), finish 4 leadership books.",
          keyResults: [
            {
              slug: "bible_chapters",
              title: "Bible Chapters Read",
              metricType: "counter",
              unit: "chapters",
              targetTotal: 1189,
              isCumulative: true,
              // Jan: 124, Feb: 112, Mar: 124, Apr: 120, May: 124, Jun: 120, Jul: 124, Aug: 124, Sep: 120, Oct: 97, Nov: 0, Dec: 0
              statedMonthlyValues: [124, 112, 124, 120, 124, 120, 124, 124, 120, 97, 0, 0],
              statedWeeklyValues: [28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 0, 0],
              statedDailyValues: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0],
            },
            {
              slug: "prayer_hours",
              title: "Prayer Hours (05:00 - 06:00)",
              metricType: "duration",
              unit: "hours",
              targetTotal: 365,
              isCumulative: true,
              statedMonthlyValues: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
              statedWeeklyValues: [7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7],
              statedDailyValues: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            },
            {
              slug: "books_finished",
              title: "Leadership & Growth Books",
              metricType: "counter",
              unit: "books",
              targetTotal: 4,
              isCumulative: true,
              statedMonthlyValues: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
              statedWeeklyValues: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
              statedDailyValues: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            },
          ],
        },
      ],
    },
    {
      key: "health",
      name: "Health & Vitality",
      color: "#06b6d4", // Cyan
      objectives: [
        {
          title: "100% Vibrant Health, Rest & Check-ups",
          description: "Exercise 30 mins 4+ days/week, 6.5–7 hrs sleep, full medical check-ups in Feb and Aug.",
          keyResults: [
            {
              slug: "exercise_days",
              title: "Exercise Sessions (30 min)",
              metricType: "counter",
              unit: "sessions",
              targetTotal: 208, // 4 days * 52 weeks
              isCumulative: true,
              statedMonthlyValues: [16, 16, 18, 17, 18, 17, 18, 18, 17, 18, 17, 18],
              statedWeeklyValues: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
              statedDailyValues: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            },
          ],
        },
      ],
    },
    {
      key: "material",
      name: "Material Goals & Office",
      color: "#f59e0b", // Amber
      objectives: [
        {
          title: "Office Opening, Equipment & Major Assets",
          description: "Open equipped office by 31 Aug, phone/PC by 30 Sep, Nov youth event, bike & house rent by 31 Dec.",
          keyResults: [
            {
              slug: "material_items_acquired",
              title: "Material Milestones Acquired",
              metricType: "counter",
              unit: "items",
              targetTotal: 8,
              isCumulative: true,
              statedMonthlyValues: [1, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 2],
              statedWeeklyValues: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
              statedDailyValues: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            },
          ],
        },
      ],
    },
  ],
  milestones: [
    {
      targetDate: "2027-01-31",
      rankCode: "FD",
      rankName: "Full Distributor",
      mainAchievement: "1 team, 1 PC, shoes & clothes bought",
      nextAction: "Sign up and start training",
    },
    {
      targetDate: "2027-02-28",
      rankCode: "CD",
      rankName: "Consistent Distributor",
      mainAchievement: "2 PC",
      nextAction: "Stay consistent, no missed weeks",
    },
    {
      targetDate: "2027-03-31",
      rankCode: "M",
      rankName: "Manager",
      mainAchievement: "2 teams, 3 PC",
      nextAction: "Q1 review on 31 Mar",
    },
    {
      targetDate: "2027-04-30",
      rankCode: "CM",
      rankName: "Consistent Manager",
      mainAchievement: "3 teams; produce 1 FD, 1 M and 1 PC",
      nextAction: "Leadership meeting",
    },
    {
      targetDate: "2027-05-31",
      rankCode: "SM",
      rankName: "Senior Manager",
      mainAchievement: "3 teams, 4 PC; shoes, clothes & books",
      nextAction: "Celebrate promotion",
    },
    {
      targetDate: "2027-06-30",
      rankCode: "CSM",
      rankName: "Consistent Senior Manager",
      mainAchievement: "Start planning the office; Q2 review",
      nextAction: "Office budget ready",
    },
    {
      targetDate: "2027-07-31",
      rankCode: "CSM",
      rankName: "Consistent Senior Manager",
      mainAchievement: "Finish office planning",
      nextAction: "Location & plan approved",
    },
    {
      targetDate: "2027-08-31",
      rankCode: "EM",
      rankName: "Executive Manager",
      mainAchievement: "4 teams; office opened; 2 Senior Managers produced",
      nextAction: "Opening day",
    },
    {
      targetDate: "2027-09-30",
      rankCode: "D",
      rankName: "Director",
      mainAchievement: "6 teams; 1 EM, 1 PC; phone or PC bought",
      nextAction: "Q3 review on 30 Sep",
    },
    {
      targetDate: "2027-10-31",
      rankCode: "C.Dir",
      rankName: "Consistent Director",
      mainAchievement: "5 teams; more office tools; Bible finished 25 Oct",
      nextAction: "Event planning starts",
    },
    {
      targetDate: "2027-11-30",
      rankCode: "C.Dir",
      rankName: "Consistent Director",
      mainAchievement: "4 teams; organise the event 'Shaping the Future of Young Minds'",
      nextAction: "Event day (date to be fixed)",
    },
    {
      targetDate: "2027-12-31",
      rankCode: "Em.D",
      rankName: "Emerald Director",
      mainAchievement: "6 teams; bike & house rent; year review",
      nextAction: "Annual review & 2028 plan",
    },
  ],
  materialGoals: [
    {
      targetDate: "2027-01-31",
      item: "Shoes & clothes",
      month: "January",
      notes: "Reward for starting strong",
    },
    {
      targetDate: "2027-05-31",
      item: "Shoes, clothes & books",
      month: "May",
      notes: "Books support leadership growth",
    },
    {
      targetDate: "2027-07-31",
      item: "Plan the office",
      month: "June–July",
      notes: "Location, rent, layout, budget",
    },
    {
      targetDate: "2027-08-31",
      item: "Office opened and equipped",
      month: "August",
      notes: "Furniture, internet, power, signboard",
    },
    {
      targetDate: "2027-09-30",
      item: "Phone (Samsung) or PC",
      month: "September",
      notes: "Decide which one by 31 Aug",
    },
    {
      targetDate: "2027-10-31",
      item: "More office tools",
      month: "October",
      notes: "Printer, projector, chairs, etc.",
    },
    {
      targetDate: "2027-11-30",
      item: "Event: 'Shaping the Future of Young Minds'",
      month: "November",
      notes: "Venue, speakers, invites, sound",
    },
    {
      targetDate: "2027-12-31",
      item: "Bike & house rent",
      month: "December",
      notes: "Pay rent before the year ends",
    },
  ],
  eventPlan: {
    theme: "Shaping the Future of Young Minds",
    month: "November 2027",
    timeline: [
      { date: "2027-08-31", milestone: "Date & venue fixed" },
      { date: "2027-09-30", milestone: "Speakers & budget confirmed" },
      { date: "2027-10-15", milestone: "Invitations & promotion launched" },
      { date: "2027-11-01", milestone: "Final confirmations" },
      { date: "2027-11-30", milestone: "Event day & within 7 days report & follow-up" },
    ],
  },
  timetableRules: [
    {
      title: "Early Morning Prayer (1 Hour)",
      daysOfWeek: [1, 2, 3, 4, 5, 6, 0], // Every day
      startTime: "05:00",
      endTime: "06:00",
      durationMinutes: 60,
      category: "spiritual_prayer",
    },
    {
      title: "Bible Reading (4 Chapters)",
      daysOfWeek: [1, 2, 3, 4, 5, 6, 0], // Every day
      startTime: "06:00",
      endTime: "06:45",
      durationMinutes: 45,
      category: "spiritual_bible",
    },
    {
      title: "Exercise (30 min), Bath, Breakfast, Travel",
      daysOfWeek: [1, 2, 3, 4, 5, 6], // Mon-Sat
      startTime: "06:45",
      endTime: "08:45",
      durationMinutes: 120,
      category: "health_exercise",
    },
    {
      title: "Team Devotion & Today's Target Declaration",
      daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
      startTime: "09:30",
      endTime: "10:00",
      durationMinutes: 30,
      category: "business_routine",
    },
    {
      title: "Morning Prospecting Basic (6 prospects)",
      daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
      startTime: "10:00",
      endTime: "12:00",
      durationMinutes: 120,
      category: "business_prospecting",
    },
    {
      title: "Break and Lunch",
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: "12:00",
      endTime: "12:30",
      durationMinutes: 30,
      category: "health_nutrition",
    },
    {
      title: "Study & Reading: Bible & 4 Books (20 pages)",
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: "12:30",
      endTime: "13:30",
      durationMinutes: 60,
      category: "growth_reading",
    },
    {
      title: "Skills and Leadership Training",
      daysOfWeek: [1, 2, 3, 4], // Mon-Thu
      startTime: "13:30",
      endTime: "14:30",
      durationMinutes: 60,
      category: "business_training",
    },
    {
      title: "Friday Weekly Numbers Review & Uplines Report",
      daysOfWeek: [5], // Friday
      startTime: "13:30",
      endTime: "14:30",
      durationMinutes: 60,
      category: "review_weekly",
    },
    {
      title: "Planning Office, Event, Budget & 15-min Walk",
      daysOfWeek: [1, 2, 3, 4], // Mon-Thu
      startTime: "14:30",
      endTime: "15:30",
      durationMinutes: 60,
      category: "business_planning",
    },
    {
      title: "Friday Weekend & Next Week Plan",
      daysOfWeek: [5], // Friday
      startTime: "14:30",
      endTime: "15:00",
      durationMinutes: 30,
      category: "business_planning",
    },
    {
      title: "Follow-up Prospects, Team & Daily Report",
      daysOfWeek: [1, 2, 3, 4], // Mon-Thu
      startTime: "15:30",
      endTime: "17:00",
      durationMinutes: 90,
      category: "business_followup",
    },
    {
      title: "Daily Review & Tomorrow's Top 3",
      daysOfWeek: [1, 2, 3, 4], // Mon-Thu 16:45-17:00
      startTime: "16:45",
      endTime: "17:00",
      durationMinutes: 15,
      category: "review_daily",
    },
    {
      title: "Friday Daily Review",
      daysOfWeek: [5], // Friday 14:45-15:00
      startTime: "14:45",
      endTime: "15:00",
      durationMinutes: 15,
      category: "review_daily",
    },
    {
      title: "Night Session (Team Zoom, Online Prospecting, Daily Report)",
      daysOfWeek: [1, 2, 3, 4, 5, 6, 0], // Nights per week varies per month
      startTime: "19:30",
      endTime: "22:30",
      durationMinutes: 180,
      category: "business_night",
      monthlyNightHours: {
        1: 1, // Jan: 1 hr (3 nights/wk)
        2: 1, // Feb: 1 hr (3 nights/wk)
        3: 1, // Mar: 1 hr (3 nights/wk)
        4: 1, // Apr: 1 hr (3 nights/wk)
        5: 1, // May: 1 hr (3 nights/wk)
        6: 1, // Jun: 1 hr (3 nights/wk)
        7: 1, // Jul: 1 hr (3 nights/wk)
        8: 2, // Aug: 2 hrs (5 nights/wk)
        9: 3.5, // Sep: 3.5 hrs (5 nights/wk)
        10: 2.5, // Oct: 2.5 hrs (5 nights/wk)
        11: 2, // Nov: 2 hrs (5 nights/wk)
        12: 3.5, // Dec: 3.5 hrs (5 nights/wk)
      },
    },
  ],
};

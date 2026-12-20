window.SEED = {
  "users": [
    {
      "id": "u1",
      "name": "Aarav Sharma",
      "email": "aarav@campus.edu",
      "password": "password123",
      "department": "Computer Science",
      "year": "3rd Year",
      "bio": "Full-stack enthusiast who loves building tools for students.",
      "skills": ["JavaScript", "React", "Node.js", "MongoDB"],
      "interests": ["Web Development", "EdTech", "Open Source"]
    },
    {
      "id": "u2",
      "name": "Priya Reddy",
      "email": "priya@campus.edu",
      "password": "password123",
      "department": "Information Technology",
      "year": "2nd Year",
      "bio": "UI/UX designer who codes a little. Always sketching interfaces.",
      "skills": ["UI/UX", "Figma", "HTML", "CSS"],
      "interests": ["EdTech", "Design", "Mobile Apps"]
    },
    {
      "id": "u3",
      "name": "Rohan Mehta",
      "email": "rohan@campus.edu",
      "password": "password123",
      "department": "Electronics",
      "year": "4th Year",
      "bio": "Embedded systems and IoT tinkerer. Hackathon regular.",
      "skills": ["Arduino", "Python", "IoT", "C++"],
      "interests": ["IoT", "Smart Campus", "Robotics"]
    },
    {
      "id": "u4",
      "name": "Sneha Iyer",
      "email": "sneha@campus.edu",
      "password": "password123",
      "department": "Computer Science",
      "year": "3rd Year",
      "bio": "Machine learning and data nerd. Coffee-powered notebooks.",
      "skills": ["Python", "Machine Learning", "Pandas", "SQL"],
      "interests": ["AI", "Data Science", "EdTech"]
    },
    {
      "id": "u5",
      "name": "Karthik Nair",
      "email": "karthik@campus.edu",
      "password": "password123",
      "department": "Computer Science",
      "year": "2nd Year",
      "bio": "Android developer learning backend development.",
      "skills": ["Java", "Android", "Firebase"],
      "interests": ["Mobile Apps", "Open Source", "Smart Campus"]
    },
    {
      "id": "u6",
      "name": "Ananya Gupta",
      "email": "ananya@campus.edu",
      "password": "password123",
      "department": "Management Studies",
      "year": "Final Year",
      "bio": "Product thinker. I turn ideas into roadmaps and pitch decks.",
      "skills": ["Product Management", "Presentation", "Research"],
      "interests": ["Startups", "EdTech", "Design"]
    }
  ],
  "projects": [
    {
      "id": "p1",
      "title": "Campus Bus Tracker",
      "description": "A live bus tracking web app so students can see where campus buses are and get arrival estimates. Needs a map UI, a lightweight backend, and someone to sort out the GPS hardware side.",
      "ownerId": "u1",
      "skillsNeeded": ["UI/UX", "IoT", "Node.js"],
      "tags": ["Smart Campus", "Web Development", "IoT"],
      "members": ["u1"],
      "requests": [],
      "status": "open",
      "createdAt": "2026-11-28T09:30:00.000Z"
    },
    {
      "id": "p2",
      "title": "StudyBuddy AI",
      "description": "An AI assistant that builds personalised study plans from a student's syllabus and exam dates. Looking for ML folks and a designer to make it pleasant to use.",
      "ownerId": "u4",
      "skillsNeeded": ["Machine Learning", "UI/UX", "JavaScript"],
      "tags": ["AI", "EdTech", "Data Science"],
      "members": ["u4", "u2"],
      "requests": [],
      "status": "open",
      "createdAt": "2026-12-02T14:10:00.000Z"
    },
    {
      "id": "p3",
      "title": "Lost & Found Portal",
      "description": "A simple portal where students post lost or found items with photos and get matched automatically. Great beginner-friendly project.",
      "ownerId": "u5",
      "skillsNeeded": ["HTML", "CSS", "JavaScript", "Firebase"],
      "tags": ["Smart Campus", "Mobile Apps", "Open Source"],
      "members": ["u5"],
      "requests": [],
      "status": "open",
      "createdAt": "2026-12-08T11:00:00.000Z"
    },
    {
      "id": "p4",
      "title": "Smart Classroom Energy Monitor",
      "description": "Sensors that track classroom occupancy and switch off lights and fans automatically, with a dashboard that shows energy saved.",
      "ownerId": "u3",
      "skillsNeeded": ["Arduino", "Python", "JavaScript"],
      "tags": ["IoT", "Smart Campus", "Robotics"],
      "members": ["u3"],
      "requests": [],
      "status": "open",
      "createdAt": "2026-12-12T16:45:00.000Z"
    },
    {
      "id": "p5",
      "title": "Alumni Mentorship Matcher",
      "description": "Match current students with alumni mentors based on career interests. Prototype finished, now we are collecting feedback.",
      "ownerId": "u6",
      "skillsNeeded": ["Research", "Presentation"],
      "tags": ["Startups", "EdTech"],
      "members": ["u6", "u1"],
      "requests": [],
      "status": "closed",
      "createdAt": "2026-11-15T08:20:00.000Z"
    }
  ],
  "threads": [
    {
      "id": "t1",
      "category": "Project Help",
      "title": "Best way to show live location on a map without paying for an API?",
      "body": "We are building a bus tracker and want a free option for the map layer. Any recommendations that work well on mobile?",
      "authorId": "u1",
      "createdAt": "2026-12-14T10:00:00.000Z",
      "replies": [
        {
          "id": "r1",
          "authorId": "u3",
          "text": "Leaflet with OpenStreetMap tiles is free and works nicely on phones. Throttle position updates to every few seconds to save battery.",
          "createdAt": "2026-12-14T12:30:00.000Z"
        },
        {
          "id": "r2",
          "authorId": "u5",
          "text": "Seconding Leaflet. Firebase realtime database also pairs well for pushing live positions.",
          "createdAt": "2026-12-14T15:05:00.000Z"
        }
      ]
    },
    {
      "id": "t2",
      "category": "Hackathons",
      "title": "Inter-college hackathon in January: who is in?",
      "body": "Looking to form a team of four for the January hackathon. Open to all branches. Drop your skills below.",
      "authorId": "u3",
      "createdAt": "2026-12-16T09:15:00.000Z",
      "replies": [
        {
          "id": "r3",
          "authorId": "u2",
          "text": "I can handle design and prototyping. Count me in!",
          "createdAt": "2026-12-16T11:40:00.000Z"
        }
      ]
    },
    {
      "id": "t3",
      "category": "Study Groups",
      "title": "Weekly ML study circle, Thursdays 6 PM",
      "body": "Starting a casual study circle for machine learning basics. We will work through notebooks together. Beginners welcome.",
      "authorId": "u4",
      "createdAt": "2026-12-17T18:20:00.000Z",
      "replies": []
    },
    {
      "id": "t4",
      "category": "Resources",
      "title": "Free design resources for student projects",
      "body": "Sharing a list of free icon packs, font pairings and UI kits that are fine to use in academic projects. Add yours in the replies.",
      "authorId": "u2",
      "createdAt": "2026-12-18T13:00:00.000Z",
      "replies": [
        {
          "id": "r4",
          "authorId": "u6",
          "text": "Adding free presentation templates and a pitch deck checklist to this list. Will post details soon.",
          "createdAt": "2026-12-18T16:10:00.000Z"
        }
      ]
    }
  ],
  "notifications": [
    {
      "id": "n1",
      "userId": "u1",
      "text": "Rohan Mehta replied to your thread about live location maps.",
      "link": "#/forum/t1",
      "read": false,
      "createdAt": "2026-12-14T12:30:00.000Z"
    },
    {
      "id": "n2",
      "userId": "u1",
      "text": "Welcome to Smart Campus Collaboration! Complete your profile to get better teammate matches.",
      "link": "#/profile/u1",
      "read": false,
      "createdAt": "2026-12-01T08:00:00.000Z"
    }
  ],
  "forumCategories": ["General", "Project Help", "Hackathons", "Study Groups", "Resources"]
};

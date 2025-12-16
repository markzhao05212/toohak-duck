```javascript
let data = {
    users : [
        {
            userId: 1,
            nameFirst: "Axel",
            nameLast: "Anderson",
            email: "notmyemail@example.com",
            password: "totallyrealpassword",
            historyPassword: ["totallyrealpassword"]
            numFailedPasswordsSinceLastLogin: 3,
	    numSuccessfulLogins: 1
        }
    ],

    quizzes = [
        {
            quizId: 1,
            userId: 1,                        // reference to users
            timeCreated: 1737851300000,       // unix timestamp of when quiz was created 
            timeLastEdited: 1737851539045,    // unix timestamp of when the quiz was last modified
            name: "not a quiz",
            description: "this is not a quiz"
        }
    ]
}
```

## User


interface adminUserDetails requires numSuccessfulLogins and numFailedPasswordsSinceLastLogin. 

User has a one-to-many relationship with quizzes. The quiz owns a reference to the userId. Because of the small scale, we can lookup quizId userId pairs with a linear search.

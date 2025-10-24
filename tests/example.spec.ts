import { test, expect } from "@playwright/test";

// Helper function to parse and fix timestamps
const timeFix = (time: string): Date => {
  const isoString = time.split(" ")[0]; // Extract the ISO 8601 portion
  return new Date(isoString); // Return a Date object
};

// Helper function to check if timestamps are sorted (newest to oldest)
const areTimestampsSorted = (timeArray: Date[]): boolean => {
  for (let i = 1; i < timeArray.length; i++) {
    if (timeArray[i] > timeArray[i - 1]) {
      return false; // If any timestamp is newer than the previous one, it's not sorted
    }
  }
  return true; // All timestamps are sorted
};

//rather than have this line in each test we can load the page in a beforeEach test
test.beforeEach(async ({ page }) => {
  await page.goto("https://news.ycombinator.com/newest");
});

test("find articles", async ({ page }) => {
  // await page.goto("https://news.ycombinator.com/newest");

  // Expect the page title to contain "Hacker News" so we know were onthe right page
  const title = await page.title();
  await expect(page).toHaveTitle("New Links | Hacker News"); //assert that the title is as expected
  console.log("Page title is:", await page.title()); //confirm what the title is showing

  // Check if the articles are loaded and contain an age timestamp
  // Locate all 'span' elements with the class 'age'
  const timestamps = await page.locator("span.age");

  // Count the number of matching elements to track it to 100
  const count = await timestamps.count();

  // Assert that there is at least one 'span.age' element present
  expect(count).toBeGreaterThan(0);

  //log the number of articles found
  // console.log(`Found ${count} articles with timestamps.`);
});

test("check for any articles with null or undefined timestamps", async ({ page }) => {
  // await page.goto("https://news.ycombinator.com/newest");
  const locator = await page.locator("span.age");
  const count = await locator.count();
  for (let i = 0; i < count; i++) {
    const time = await locator.nth(i).getAttribute("title"); // Get 'title' attribute
    if (!time) {
      console.error("Found null or undefined timestamp:", time);
      throw new Error("Test failed: Found null or undefined timestamp.");
    }
  }

});

test("articles sorted by date", async ({ page }) => {
  // await page.goto("https://news.ycombinator.com/newest");

  const timeArray: Date[] = []; //tell tyoescript that timeArray is an array of dates objects
  let hasMore = true; // Flag to check if there are more pages to load

  while (hasMore && timeArray.length < 100) {
    // Evaluate all timestamps in one go using evaluateAll
    const locator = await page.locator("span.age");
    const count = await locator.count();
    for (let i = 0; i < count; i++) {
      const time = await locator.nth(i).getAttribute("title"); // Get 'title' attribute
      if (time) {
        const dateTime = timeFix(time);
        timeArray.push(dateTime);
      }
    }

    // console.log(`timeArray length is ${timeArray.length}`)
    //Alt method below to get the timestamps commented out
    // const articleTimeStamps = await locator.evaluateAll((elements) => elements.map((element) => element.getAttribute("title"))) // Extract 'title' attributes
    // await articleTimeStamps.forEach((time) => {
    //   expect(time).toBeTruthy(); // Assert that timestamps are not null
    //   if (!time) {
    //     console.error("Found null or undefined timestamp:", time);
    //     throw new Error("Test failed: Found null or undefined timestamp.");
    //   }
    // })
    // const newTimestamps = articleTimeStamps.map((time) => {
    //   if (!time) {
    //     // This shouldn't occur due to the earlier validation, but keep this as a safeguard
    //     throw new Error("Unexpected null or undefined timestamp encountered.");
    //   }
    //   return timeFix(time); // Use your helper function to convert to Date for javascript
    // });
    // // Add the new timestamps to the timeArray
    // timeArray.push(...newTimestamps);


    // Check if "More" link is visible to load the next page
    
    const moreLink = await page.getByRole("link", {
      name: "More",
      exact: true,
    });
    hasMore = await moreLink.isVisible();

    //if there are more articles to load and we havent reached 100 articles click the more link
    if (hasMore && timeArray.length < 100) {
      await moreLink.click();
      await page.waitForLoadState("networkidle"); // Wait for the next page to load
    } else {
      hasMore = false; // Stop if no more pages or 100 timestamps collected
    }
  }

  // make note if there are less than 100 articles total even if they are sorted
  if (timeArray.length < 100) {
    console.log(`There are only ${timeArray.length} total articles`);
  }

  // Validate if timestamps are sorted
  const first100Timestamps = timeArray.slice(0, 100);
  console.log("First 100 timestamps length:", first100Timestamps.length);
  const isSorted = areTimestampsSorted(first100Timestamps);
  console.log(
    "Are the first 100 timestamps sorted newest to oldest?",
    isSorted
  );
  expect(isSorted).toBe(true); // Assert that timestamps are sorted
});

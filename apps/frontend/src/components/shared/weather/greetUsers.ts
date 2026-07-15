export const greetUser = (username: string): string => {
  const currentHour = new Date().getHours();
  let greeting = '';
  if (currentHour < 12) {
    greeting = 'Good Morning';
  } else if (currentHour > 18) {
    greeting = 'Good Afternoon';
  } else {
    greeting = 'Welcome back';
  }
  return `${greeting}, ${username} 👋`;
};

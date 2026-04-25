import './App.css';
import { useEffect, useState } from 'react';

let weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function App() {
  const [recipeList, setRecipeList] = useState([]);
  const [displayForm, setDisplayForm] = useState(false);

  useEffect(() => {
    async function fetchRecipes() {
      const recipes = await getAllRecipes();
      setRecipeList(recipes);
    }
    fetchRecipes();
  }, []);

  const plannedList = getPlannedRecipes(recipeList);
  const previouslyMadeList = recipeList.filter(item => !plannedList.includes(item));

  let map = new Map();
  plannedList.forEach(item => {
    const [y, m, d] = item.planned.split("-").map(Number);
    const weekday = new Date(y, m-1, d).getDay();


    map.set(weekday, item);
  });

  let previouslyMadeRecipes = [];
  previouslyMadeList.forEach(item => {
    previouslyMadeRecipes.push(
      <RecipeContainer
        key={item.id}
        title={item.title} 
        url={item.url}
      />
    );
  });

  return (
    <div className='App'>
      {displayForm ? (
        <AddRecipeForm 
          setDisplayForm={setDisplayForm} 
          setRecipeList={setRecipeList}
        />
      ) : (
        <>
        <Banner 
          setDisplayForm={setDisplayForm} 
        />
        <WeekContainer
          weekdayRecipeMap={map} 
        />
        <PreviousRecipeContainer
          recipeList={previouslyMadeRecipes} 
        />
        </>
      )}
    </div>
  );
}

function Banner({ setDisplayForm }) {
  return (
    <div className='Banner'>
      <span className='pageTitle'>Recipe Book</span>
      <button className='addRecipe' onClick={() => setDisplayForm(true)}>
        +
      </button>
    </div>
  );
}

function AddRecipeForm({ setDisplayForm, setRecipeList }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop page refresh

    const formData = {
      title: name,
      url: url
    };

    await saveNewRecipe(formData, setRecipeList);
    setDisplayForm(false);
  };
  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="recipeFormName">Recipe Name:</label><br/>
      <input type="text" id="recipeFormName" name="recipeFormName" onChange={(e) => setName(e.target.value)}/><br/>
      <label htmlFor="recipeFormUrl">Url:</label><br/>
      <input type="text" id="recipeFormUrl" name="recipeFormUrl" onChange={(e) => setUrl(e.target.value)}/>
      <button className='submitFormButton' type='submit'>Add Recipe</button>
      <button className='exitForm' type='button' onClick={() => setDisplayForm(false)}>Cancel</button>
    </form>
  );
}

function PreviousRecipeContainer({ recipeList }) {
  return (
    <div className='PrevousRecipeContainer'>
      <p>Previously Made</p>
      <div className='recipeList'>{recipeList}</div>
    </div>
  );
}

// weekdayRecipeMap is a map of DayContainer components,
// which are mapped according to the day of the week they are planned
function WeekContainer({ weekdayRecipeMap }) {
  let today = new Date().getDay()
  let dayContainerList = [];

  for (let i = 0; i < 7; i++) {
    const dayIndex = (today + i) % 7;
    const recipe = weekdayRecipeMap.get(dayIndex);

    dayContainerList.push(
      <DayContainer
        key={dayIndex}
        weekday={weekdays[dayIndex]}
        recipe={recipe}
      />
    );
  }

  return (
    <div className='WeekContainer'>
      <div>{dayContainerList}</div>
    </div>
  );
}

// Render every day of the week and conditionally render
// a RecipeContainer only if there is a recipe for that day of the week.
function DayContainer({ weekday, recipe }) {
  return (
    <div className='DayContainer'>
      <p className='weekday'>{weekday}</p>

      {recipe && (
        <RecipeContainer
          title={recipe.title}
          url={recipe.url}
        />
      )}
    </div>
  );
}

function RecipeContainer({ title, url }) {
  return (
    <div className='RecipeContainer'>
      <button className='url' onClick={() => redirect(url)}>
        {title}
      </button>
    </div>
  );
}

function redirect(url) {
  window.location.href = url;
}

async function getAllRecipes() {
  let  recipeList = []

  try {
    const response = await fetch('http://localhost:9000/getAllRecipes')
    if(!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    recipeList = data;
  } catch (error) {
    console.error(`Error getting recipes: ${error}`);
  }

  return recipeList
}

function getPlannedRecipes(recipeList) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return recipeList.filter(item => {
    if (!item.planned) return false;

    const plannedDate = new Date(item.planned);
    plannedDate.setHours(0, 0, 0, 0);

    const diff = (plannedDate - today) / (1000 * 60 * 60 * 24);

    return !isNaN(plannedDate) && plannedDate >= today && diff < 7;
  });
}

async function saveNewRecipe(formData, setRecipeList) {
  const url = new URL("http://localhost:9000/saveNewRecipe");

  url.searchParams.append("url", formData.url);
  url.searchParams.append("recipe_name", formData.title);

  try {
    const response = await fetch(url, {
      method: "POST"
    });

    if(!response.ok) {
      throw new Error("Error saving new recipe");
    }

    const recipes = await getAllRecipes();
    setRecipeList(recipes);
  } catch (error) {
    console.error(error);
  }
}

export default App;

/*
   Copyright 2026 WeAreFrank!

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
package org.wearefrank.ladybug.storage.database;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.wearefrank.ladybug.MetadataExtractor;

public class MetadataQueryParameterTest {

	// The JDBC driver rejects a query when the number of arguments differs from the number of placeholders
	@ParameterizedTest
	@CsvSource({
		"Microsoft SQL Server, 10, 0",
		"Microsoft SQL Server, 10, 20",
		"Microsoft SQL Server, -1, 0",
		"Oracle, 10, 0",
		"Oracle, 10, 20",
		"PostgreSQL, 10, 0",
		"PostgreSQL, 10, 20",
		"H2, 10, 0"
	})
	public void number_of_placeholders_matches_number_of_arguments(String databaseName, int limit, int offset) throws Exception {
		DbmsSupport dbmsSupport = new DbmsSupport();
		Field commonDatabaseName = DbmsSupport.class.getDeclaredField("commonDatabaseName");
		commonDatabaseName.setAccessible(true);
		commonDatabaseName.set(dbmsSupport, databaseName);
		DatabaseStorage storage = new DatabaseStorage();
		storage.setDbmsSupport(dbmsSupport);
		storage.setMetadataExtractor(new MetadataExtractor());
		StringBuilder query = new StringBuilder();
		List<Object> args = new ArrayList<>();
		List<Integer> argTypes = new ArrayList<>();

		storage.buildMetadataQuery(limit, offset, Arrays.asList("storageId", "application"),
				Arrays.asList(null, "frank"), Arrays.asList(null, null), query, args, argTypes);

		long placeholders = query.chars().filter(c -> c == '?').count();
		assertEquals(placeholders, args.size(), query + " " + args);
		assertEquals(args.size(), argTypes.size());
	}
}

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
package org.wearefrank.ladybug;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.inject.Qualifier;

/**
 * CDI (Quarkus) qualifier for the correctedMetadataNames bean (see {@link Config}). Spring selects that bean by name
 * via <code>@Resource(name="correctedMetadataNames")</code>, but CDI resolves by type and qualifiers. Without this
 * qualifier the correctedMetadataNames producer would also be a candidate for its own <code>List&lt;String&gt;</code>
 * parameter (which should receive the, possibly user-defined, metadataNames bean).
 */
@Qualifier
@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.FIELD, ElementType.METHOD, ElementType.PARAMETER, ElementType.TYPE})
public @interface CorrectedMetadataNames {
}
